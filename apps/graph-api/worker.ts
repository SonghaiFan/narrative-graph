import { suggestionFormat, suggestionPrompt, checkSuggestion } from '../web/services/suggest';
import { narrate, writingInstructions, proseFormat } from '../web/services/narration';
import { DurableObject } from 'cloudflare:workers';
import { buildSystemInstruction, responseSchema, extractGraph, prepareInstruction } from '../web/services/ai';

const origin = 'https://narrative-graph.songhai.site';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
};
const fail = (status: number, error: string) => Response.json({ error }, { status, headers });

export class DailyQuota extends DurableObject {
  take() {
    const day = new Date().toISOString().slice(0, 10);
    const usage = this.ctx.storage.kv.get<{day: string, count: number}>('usage');
    const count = usage?.day === day ? usage.count : 0;
    if (count >= 50) return false;
    this.ctx.storage.kv.put('usage', { day, count: count + 1 });
    return true;
  }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const writing = path === '/write';
    const suggesting = path === '/suggest';
    if (!writing && !suggesting && path !== '/generate') return fail(404, 'Unknown route.');
    if (request.headers.get('Origin') !== origin) return fail(403, 'Use Narrative Graph.');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return fail(405, 'Use POST.');
    if (!request.headers.get('Content-Type')?.startsWith('application/json')) return fail(415, 'Use JSON.');
    if (!request.headers.has('Content-Length') || Number(request.headers.get('Content-Length')) > 64000 ||
        request.headers.has('Content-Encoding')) return fail(413, 'Shorten your prompt.');
    const body = await request.json().catch(() => null) ?? {};
    const { prompt, rows, cols, extract = false, events, links, keep = [], mode, context } = body;
    const search = suggesting ? mode === 'news' : body.search;
    if (writing) {
      if (!Array.isArray(keep) || keep.length > 100 || !keep.every(p => Number.isInteger(p?.time) && typeof p.text === 'string' && p.text.trim()) ||
          !Array.isArray(events) || !events.length || events.length > 100 ||
          !events.every(e => Number.isInteger(e?.time) && Number.isInteger(e.track) && typeof e.content === 'string') ||
          !events.some(e => e.content.trim()) || !Array.isArray(links) ||
          !links.every(pair => Array.isArray(pair) && pair.length === 2 && pair.every(i => Number.isInteger(i) && i >= 0 && i < events.length)))
        return fail(400, 'Use a graph with text and up to 100 events.');
    } else if (suggesting) {
      if (!['source','fiction','news'].includes(mode) || !['Continue','Branch','Merge'].includes(context?.action)
          || !Array.isArray(context.slots) || ![1,2].includes(context.slots.length)
          || (mode === 'source' && typeof context.source !== 'string'))
        return fail(400, 'Check the event and its direction.');
    } else if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > (extract ? 12000 : 2000) || typeof extract !== 'boolean' || (extract && search) ||
        typeof search !== 'boolean' || ![rows, cols].every(n => Number.isInteger(n) && n >= 1 && n <= 50))
      return fail(400, 'Check your input length and use a grid up to 50 × 50.');
    if (!env.OPENAI_API_KEY) return fail(503, 'Hosted generation is unavailable.');
    if (!(await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' })).success)
      return fail(429, 'Please wait a minute before generating again.');
    const takeQuota = () => env.DISABLE_DAILY_QUOTA === 'true' || env.QUOTA.getByName('global').take();
    if (!writing && !(await takeQuota()))
      return fail(429, 'Daily limit reached. Try tomorrow or use your own OpenRouter key.');

    try {
      if (writing) {
        const input = {events: events.map((e,id) => ({...e,id})), links};
        const text = await narrate(input, keep, async context => {
          request.signal.throwIfAborted();
          if (!(await takeQuota())) throw fail(429, 'Daily limit reached. Try tomorrow or use your own OpenRouter key.');
          const response = await fetch('https://api.openai.com/v1/responses', {
            method: 'POST', signal: AbortSignal.timeout(90000),
            headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: 'gpt-4.1-mini', store: false, max_output_tokens: 5000,
              instructions: writingInstructions, input: context, text: {format: proseFormat},
            }),
          });
          if (!response.ok) throw fail(502, 'Writing service unavailable. Please retry.');
          const data = await response.json();
          const output = data.output?.flatMap(item => item.content ?? []).find(p => p.type === 'output_text');
          if (data.status !== 'completed' || !output?.text) throw fail(502, 'Try a smaller graph.');
          return output.text;
        });
        return Response.json({ text }, { headers });
      }
      const sources = new Map();
      async function complete(instructions: string, input: string, web: boolean, format?: object) {
        request.signal.throwIfAborted();
        const response = await fetch('https://api.openai.com/v1/responses', {
          method:'POST', signal:AbortSignal.timeout(90000),
          headers:{Authorization:`Bearer ${env.OPENAI_API_KEY}`, 'Content-Type':'application/json'},
          body:JSON.stringify({
            model:'gpt-4.1-mini',store:false,max_output_tokens:format ? 5000 : 1600,
            instructions,input,
            ...(format && {text:{format:{type:'json_schema',...format}}}),
            ...(web && {tools:[{type:'web_search',search_context_size:'low'}],tool_choice:'required',
              max_tool_calls:1,include:['web_search_call.action.sources']}),
          }),
        });
        if (!response.ok) throw fail(502, 'Generation service unavailable. Please retry.');
        const data = await response.json();
        if (data.status !== 'completed') throw fail(502, 'Try a narrower topic or a shorter passage.');
        const parts = data.output.flatMap(item => item.content ?? []);
        const text = parts.filter(p=>p.type==='output_text').map(p=>p.text).join('\n').trim();
        if (!text) throw fail(502,'No text returned. Try again.');
        if (web) {
          for (const source of [...parts.flatMap(p => p.annotations ?? []), ...data.output.flatMap(item => item.action?.sources ?? [])]) {
            if (/^https?:\/\//i.test(source.url) && !sources.has(source.url))
              sources.set(source.url, { title: source.title || source.url, uri: source.url });
          }
          if (!sources.size) throw fail(502,'No web sources found. Try a more specific news topic.');
        }
        return text;
      }
      if (suggesting) {
        const text = await complete(suggestionPrompt(mode), JSON.stringify(context), search, suggestionFormat);
        const citations = [...sources.values()];
        try {
          const proposed = checkSuggestion(JSON.parse(text).events, context.slots.length, mode, context.source, citations);
          return Response.json({events:proposed, sources:citations}, {headers});
        } catch { return fail(422, 'No supported event found. Try another direction or add it manually.'); }
      }
      const sourceText = extract ? prompt : await complete(prepareInstruction(search,cols),prompt,search);
      if (!extract && !(await takeQuota())) return fail(429,'Daily limit reached. Try tomorrow or use your own OpenRouter key.');
      const minNodes = 1, maxNodes = Math.min(18,rows*cols);
      const schema = responseSchema(rows,cols,search);
      Object.assign(schema.properties.nodes,{minItems:minNodes,maxItems:maxNodes});
      // Web citations and typography can change when the model retypes a passage.
      // Refer to whole milestones by index and recover the original text verbatim.
      const passages = search ? Array.from(new Intl.Segmenter(undefined, {granularity:'sentence'}).segment(sourceText),
        part => part.segment.trim()).filter(Boolean) : [];
      let instructions = buildSystemInstruction(rows,cols,search);
      let input = sourceText;
      if (passages.length > 1) {
        const item = schema.properties.nodes.items;
        item.required = item.required.map(key => key === 'content' ? 'passage' : key);
        Reflect.deleteProperty(item.properties, 'content');
        Object.assign(item.properties, {passage: {type:'integer', minimum:0, maximum:passages.length-1}});
        instructions += '\nInput is an indexed list. Instead of copying content, return the integer passage index for each milestone. Use each index at most once. Skip non-event lines.';
        input = JSON.stringify(passages.map((content, passage) => ({passage, content})));
      }
      const text = await complete(instructions,input,false,{name:'narrative_graph',strict:true,schema});
      const parsed = JSON.parse(text);
      if (passages.length > 1) {
        for (const node of parsed.nodes) node.content = passages[node.passage];
      }
      const nodes = extractGraph(parsed,sourceText,search);
      if (nodes.length < minNodes || nodes.length > maxNodes || nodes.some(n => !n.content.trim() || n.track < 0 || n.track >= (search ? maxNodes : rows) || n.time < 0 || n.time >= (search ? maxNodes : cols)))
        return fail(502, 'The graph did not fit the grid. Try again.');
      return Response.json({ sourceText, nodes, sources: [...sources.values()], recommendedRows: Math.max(rows, ...nodes.map(n => n.track + 1)), recommendedCols: Math.max(cols, ...nodes.map(n => n.time + 1)) }, { headers });
    } catch (error) {
      if (error instanceof Response) return error;
      if (writing) return fail(502, 'Could not verify the draft against the graph. Please retry.');
      return fail(502, 'Could not generate a complete graph. Please retry.');
    }
  },
};
