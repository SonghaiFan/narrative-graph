import { DurableObject } from 'cloudflare:workers';
import { buildSystemInstruction, responseSchema, toNodes } from '../web/services/ai';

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
    if (new URL(request.url).pathname !== '/generate') return fail(404, 'Unknown route.');
    if (request.headers.get('Origin') !== origin) return fail(403, 'Use Narrative Graph.');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return fail(405, 'Use POST.');
    if (!request.headers.get('Content-Type')?.startsWith('application/json')) return fail(415, 'Use JSON.');
    if (!request.headers.has('Content-Length') || Number(request.headers.get('Content-Length')) > 16000 ||
        request.headers.has('Content-Encoding')) return fail(413, 'Shorten your prompt.');
    const { prompt, rows, cols, search } = await request.json().catch(() => null) ?? {};
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 2000 ||
        typeof search !== 'boolean' || ![rows, cols].every(n => Number.isInteger(n) && n >= 1 && n <= 50))
      return fail(400, 'Use a prompt of up to 2,000 characters and a grid up to 50 × 50.');
    if (!env.OPENAI_API_KEY) return fail(503, 'Hosted generation is unavailable.');
    if (!(await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' })).success)
      return fail(429, 'Please wait a minute before generating again.');
    if (!(await env.QUOTA.getByName('global').take()))
      return fail(429, 'Daily limit reached. Try tomorrow or use your own OpenRouter key.');

    try {
      const minNodes = Math.min(5, cols);
      const maxNodes = Math.min(18, rows * cols);
      const schema = responseSchema(rows, cols);
      Object.assign(schema.properties.nodes, { minItems: minNodes, maxItems: maxNodes });
      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST', signal: AbortSignal.timeout(90000),
        headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gpt-4.1-mini', store: false, max_output_tokens: 5000,
          instructions: buildSystemInstruction(rows, cols, search) +
            `\nProduce a complete sequence of ${minNodes} to ${maxNodes} events spread across the timeline, one per occupied cell. Keep URLs out of the JSON. Write all node content in the user's language.`,
          input: prompt,
          text: { format: { type: 'json_schema', name: 'narrative_graph', strict: true, schema } },
          ...(search ? { tools: [{ type: 'web_search', search_context_size: 'low' }], tool_choice: 'required',
            max_tool_calls: 1, include: ['web_search_call.action.sources'] } : {}),
        }),
      });
      if (!response.ok) return fail(502, 'Generation service unavailable. Please retry.');
      const data = await response.json();
      if (data.status !== 'completed') return fail(502, 'Try a narrower topic or a smaller graph.');
      const parts = data.output.flatMap(item => item.content ?? []);
      const nodes = toNodes(JSON.parse(parts.find(part => part.type === 'output_text').text), search);
      if (nodes.length < minNodes || nodes.length > maxNodes || nodes.some(n => !n.content.trim() || n.track < 0 || n.track >= rows || n.time < 0 || n.time >= cols))
        return fail(502, 'The graph did not fit the grid. Try again.');
      const sources = new Map();
      if (search) {
        for (const source of [...parts.flatMap(p => p.annotations ?? []), ...data.output.flatMap(item => item.action?.sources ?? [])]) {
          if (/^https?:\/\//i.test(source.url) && !sources.has(source.url))
            sources.set(source.url, { title: source.title || source.url, uri: source.url });
        }
        if (!sources.size) return fail(502, 'No web sources found. Try a more specific news topic.');
      }
      return Response.json({ nodes, sources: [...sources.values()], recommendedRows: rows, recommendedCols: cols }, { headers });
    } catch {
      return fail(502, 'Could not generate a complete graph. Please retry.');
    }
  },
};
