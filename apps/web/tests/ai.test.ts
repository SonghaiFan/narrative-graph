// AI graph generation through OpenRouter. No request leaves the test: fetch is a stand-in.
import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_MODEL, OPENROUTER_URL, SUGGESTED_MODELS, prepareInstruction, buildSystemInstruction, buildRequestBody, extractJson, extractSources, generateGraphFromPrompt, toNodes,
} from '../services/ai';

const reply = (message: object, init: { ok?: boolean; status?: number } = {}) =>
  vi.fn(async () => ({
    ok: init.ok ?? true, status: init.status ?? 200, statusText: 'x',
    json: async () => ({ choices: [{ message }] }),
  } as unknown as Response));

const GRAPH = JSON.stringify({ nodes: [{ time: 0, track: 1, content: 'Ana met Ben.', attributes: [{ key: 'Entity', values: ['Ana', 'Ben'] }, {key:'Topic', values:['Meeting'] }] }] });

describe('buildRequestBody', () => {
  const body = buildRequestBody('a story', 3, 5, 'vendor/model');

  it('names the model and carries the prompt as the user message', () => {
    expect(body.model).toBe('vendor/model');
    expect(body.messages.map(m => m.role)).toEqual(['system', 'user']);
    expect(body.messages[1].content).toBe('a story');
  });

  it('puts the grid size and the JSON shape in the instructions', () => {
    const system = body.messages[0].content;
    expect(system).toContain('time from 0 to 4 and track from 0 to 2');
    expect(system).toContain('SOURCE TEXT');
    expect(system).not.toMatch(/Google/i);
  });

  it('uses role-based entity discovery across search and supplied narratives', () => {
    const research = prepareInstruction(true, 8);
    expect(research).toContain('changes of state');
    for (const search of [true, false]) {
      const prompt = buildSystemInstruction(5, 8, search);
      expect(research + prompt).not.toMatch(/researcher|career|publications|laboratories|Ada and Bo/i);
      expect(prompt).toContain('without predefined categories');
      expect(prompt).toContain('one-off and unnamed');
      expect(prompt).toContain('Resolve aliases');
      expect(prompt).toContain('only those');
    }
  });

  it('asks for a strict JSON schema', () => {
    expect(body.response_format.type).toBe('json_schema');
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.response_format.json_schema.schema.required).toEqual(['nodes']);
  });

  it('never searches while extracting', () => {
    expect(body).not.toHaveProperty('plugins');
  });
});

describe('extractJson', () => {
  it.each([
    ['plain', '{"a":1}'],
    ['in a code fence', '```json\n{"a":1}\n```'],
    ['with words around it', 'Here you go: {"a":1} Hope that helps.'],
  ])('reads JSON that is %s', (_name, text) => {
    expect(extractJson(text)).toEqual({ a: 1 });
  });

  it('refuses text with no object', () => {
    expect(() => extractJson('sorry, I cannot')).toThrow(/JSON/);
  });
});

describe('extractSources', () => {
  it('takes url citations, once each, with a title or else the address', () => {
    const message = { annotations: [
      { type: 'url_citation', url_citation: { url: 'https://a.test/1', title: 'One' } },
      { type: 'url_citation', url_citation: { url: 'https://a.test/1', title: 'One again' } },
      { type: 'url_citation', url_citation: { url: 'https://a.test/2' } },
      { type: 'something_else', url_citation: { url: 'https://a.test/3' } },
    ] };
    expect(extractSources(message)).toEqual([
      { title: 'One', uri: 'https://a.test/1' },
      { title: 'https://a.test/2', uri: 'https://a.test/2' },
    ]);
  });

  it('is empty without annotations', () => {
    expect(extractSources({})).toEqual([]);
    expect(extractSources(undefined)).toEqual([]);
  });
});

describe('toNodes', () => {
  it('turns the key/values list into the attribute record, and marks where it came from', () => {
    const [node] = toNodes(JSON.parse(GRAPH), true);
    expect(node).toMatchObject({ time: 0, track: 1, content: 'Ana met Ben.', attributes: { Entity: ['Ana', 'Ben'] }, motifSource: 'AI Search' });
    expect(node.id).toBeTruthy();
    expect(toNodes(JSON.parse(GRAPH), false)[0].motifSource).toBe('AI Creative');
  });

  it('preserves all participants, teams and works across repeated attribute groups', () => {
    const [node] = toNodes({ nodes: [{ time: 0, track: 0, content: 'Ana and Bo published Atlas at Acme.', attributes: [
      {key:'Entity', values:['Ana', 'Bo']}, {key:'Topic', values:['Publishing']},
      {key:'Entity', values:[' Bo ', 'Atlas', 'Acme', '']},
    ] }] }, true);
    expect(node.attributes).toEqual({ Entity:['Ana','Bo','Atlas','Acme'], Topic:['Publishing'] });
  });

  it('also takes attributes already written as an object', () => {
    const nodes = toNodes({ nodes: [{ time: 1, track: 0, content: 'x', attributes: { Topic: ['Tax'] } }] }, false);
    expect(nodes[0].attributes).toEqual({ Topic: ['Tax'] });
  });

  it('refuses JSON without a nodes list', () => {
    expect(() => toNodes({}, false)).toThrow(/nodes/);
  });
});

describe('generateGraphFromPrompt', () => {
  it('sends only graph inputs to the hosted endpoint without credentials', async () => {
    const fetchImpl = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ nodes:toNodes(JSON.parse(GRAPH),true),sourceText:'Ana met Ben.',sources:[{uri:'https://a.test',title:'A'}] }));
    await generateGraphFromPrompt('test', [], 3, 5, true, null, 'ignored', fetchImpl);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://narrative-api.songhai.site/generate');
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(init.body))).toEqual({prompt: 'test', rows: 3, cols: 5, search: true});
  });

  it('reports hosted quota errors without falling back to another provider', async () => {
    const fetchImpl = vi.fn(async () => Response.json({error: 'Daily limit reached'}, {status: 429}));
    await expect(generateGraphFromPrompt('p', [], 3, 5, false, null, undefined, fetchImpl)).rejects.toThrow('Daily limit reached');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('extracts supplied text in one OpenRouter call', async () => {
    const fetchImpl = reply({ content: GRAPH });
    const result = await generateGraphFromPrompt('Ana met Ben.', [], 3, 5, false, '  sk-or-1  ', 'vendor/model', fetchImpl,true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(OPENROUTER_URL);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-or-1');
    expect(JSON.parse(init.body as string).model).toBe('vendor/model');
    expect(result.nodes).toHaveLength(1);
    expect(result).toMatchObject({ sources: [], recommendedRows: 3, recommendedCols: 5 });
  });

  it('uses the default model when none is given', async () => {
    const fetchImpl = reply({ content: GRAPH });
    await generateGraphFromPrompt('Ana met Ben.', [], 3, 5, false, 'k', undefined, fetchImpl,true);
    expect(JSON.parse((fetchImpl.mock.calls[0] as any)[1].body).model).toBe(DEFAULT_MODEL);
  });

  it.each([true,false])('prepares prose then extracts only from that prose (search %s)',async search=>{
    const send = vi.fn(async (_url:string, init:RequestInit)=>{
      const isGraph = !!JSON.parse(String(init.body)).response_format;
      const message = isGraph ? {content:GRAPH} : {content:'Ana met Ben.', annotations:[{type:'url_citation',url_citation:{url:'https://a.test',title:'A'}}]};
      return Response.json({choices:[{message}]});
    });
    const result = await generateGraphFromPrompt('idea',[],3,5,search,'key','m',send);
    expect(result.sourceText).toBe('Ana met Ben.');
    expect(result.nodes[0].content).toBe(result.sourceText);
    expect(result.sources).toEqual(search ? [{title:'A',uri:'https://a.test'}] : []);
    expect(send).toHaveBeenCalledTimes(2);
    const [first,second] = send.mock.calls.map(([,init])=>JSON.parse(String(init.body)));
    expect(!!first.plugins).toBe(search);
    expect(first.response_format).toBeUndefined();
    expect(second).toEqual(buildRequestBody(result.sourceText,3,5,'m',search));
  });

  it.each([['', 'k', /API key/], ['   ', 'k', /API key/], ['k', '', /model/]] as const)(
    'refuses key %j with model %j before any request', async (key, model, message) => {
      const fetchImpl = reply({ content: GRAPH });
      const [apiKey, modelId] = key === 'k' ? [key, model] : [key, 'm'];
      await expect(generateGraphFromPrompt('p', [], 3, 5, false, apiKey, modelId, fetchImpl)).rejects.toThrow(message);
      expect(fetchImpl).not.toHaveBeenCalled();
    });

  it('reports an error from OpenRouter with its code and message', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: false, status: 401, statusText: 'Unauthorized', json: async () => ({ error: { code: 401, message: 'No auth credentials found' } }) } as unknown as Response));
    await expect(generateGraphFromPrompt('p', [], 3, 5, false, 'bad', 'm', fetchImpl)).rejects.toThrow('OpenRouter 401: No auth credentials found');
  });

  it('reports an error that comes inside a 200 reply', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: true, status: 200, statusText: 'OK', json: async () => ({ error: { code: 429, message: 'rate limited' } }) } as unknown as Response));
    await expect(generateGraphFromPrompt('p', [], 3, 5, false, 'k', 'm', fetchImpl)).rejects.toThrow('rate limited');
  });

  it('reports an empty reply', async () => {
    await expect(generateGraphFromPrompt('p', [], 3, 5, false, 'k', 'm', reply({ content: '' }))).rejects.toThrow(/No response/);
  });

  it('offers real model ids and a default among them', () => {
    expect(SUGGESTED_MODELS).toContain(DEFAULT_MODEL);
    expect(SUGGESTED_MODELS.every(id => /^[a-z0-9.-]+\/[a-z0-9.:_-]+$/i.test(id))).toBe(true);
  });
});
