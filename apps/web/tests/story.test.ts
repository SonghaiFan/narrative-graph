import { expect, it, vi, afterEach } from 'vitest';
import { assembleText, storyInput, writeStory } from '../services/story';
import { buildRequestBody, generateGraphFromPrompt, verifyExtract } from '../services/ai';
const graph = {
  nodes: ['Later.', 'Meanwhile.', 'First.'].map((content, i) => ({
    id: String(i), time: i === 0 ? 1 : 0, track: i % 2, content, attributes: { Entity: ['Ana'], Topic: ['Journey'] },
  })),
  edges: [{id:'e',sourceId:'2',targetId:'0'}],
};
afterEach(() => vi.unstubAllGlobals());

it('keeps parallel events in the same paragraph and remaps links without changing node order', () => {
  expect(assembleText(graph)).toBe('First. Meanwhile.\n\nLater.');
  expect(storyInput(graph).links).toEqual([[0,2]]);
  expect(graph.nodes[0].content).toBe('Later.');
});
it('sends only the graph to the hosted writer and keeps the response editable', async () => {
  const send = vi.fn(async (_url:string,_init:RequestInit) => Response.json({text:'A new draft.'}));
  vi.stubGlobal('fetch',send);
  expect(await writeStory(graph,null,'ignored',new AbortController().signal)).toBe('A new draft.');
  const [url, init] = send.mock.calls[0];
  expect(url).toMatch(/\/write$/);
  expect(init.headers).not.toHaveProperty('Authorization');
  expect(JSON.parse(String(init.body))).toEqual(storyInput(graph));
});
it('extracts supplied text without creative generation or web search', async () => {
  const body = buildRequestBody('A story.',3,5,false,'example',true);
  expect(body.messages[0].content).toContain('SOURCE TEXT');
  expect(body.messages[0].content).not.toContain('CREATIVE FICTION');
  expect(body).not.toHaveProperty('plugins');
  expect(body.response_format.json_schema.schema.properties.nodes.items.properties.attributes.items.properties.key.enum).toEqual(['Entity', 'Topic']);
  const send = vi.fn(async (_url:string,_init:RequestInit) => Response.json(graph));
  await generateGraphFromPrompt('First. Meanwhile. Later.', [], 3, 5, false, null, 'ignored', send, true);
  expect(JSON.parse(String(send.mock.calls[0][1].body))).toMatchObject({search:false,extract:true});
});

it('rejects invented node content when extracting an existing text', () => {
  expect(() => verifyExtract(graph.nodes, 'First. Later.')).toThrow(/original text/);
});

import { narrate, plan, reusable } from '../services/narration';

function sequence(n: number) {
  return storyInput({
    nodes: Array.from({length:n}, (_,i) => ({
      id:String(i), time:i, track:i%2, content:'Event '+i, attributes:{},
    })),
    edges: Array.from({length:n-1}, (_,i) => ({id:String(i), sourceId:String(i),targetId:String(i+1)})),
  });
}

function reply(context: string) {
  return JSON.stringify({paragraphs:JSON.parse(context).target.map(row => ({...row,text:'Draft '+row.time}))});
}

it('uses one call for a small graph and withholds future prose from earlier sections', async () => {
  expect(plan(storyInput(graph),[])).toEqual([[0,1]]);
  const ask = vi.fn(async (context:string) => reply(context));
  const text = await narrate(sequence(10),[],ask);
  expect(ask).toHaveBeenCalledTimes(2);
  expect(ask.mock.calls[0][0]).not.toContain('Event 8');
  expect(JSON.parse(ask.mock.calls[1][0])).toMatchObject({
    previous:['Draft 6','Draft 7'], parents:[{content:'Event 7'}],
  });
  expect(text.split('\n\n')).toHaveLength(10);
});

it('respects a merge and keeps concurrent events in one paragraph', () => {
  const input = sequence(7);
  input.links.push([0,3]);
  expect(plan(input,[])).toEqual([[0,1,2],[3,4,5,6]]);
});

it('retains edits to unaffected paragraphs and rewrites both ends of an edited link', async () => {
  const old = sequence(5), next = sequence(5);
  next.links.pop();
  const text = 'Custom wording\n\nB\n\nC\n\nD\n\nE';
  const keep = reusable(next,old,text);
  expect(keep.map(p=>p.time)).toEqual([0,1,2]);
  expect(await narrate(next,keep,async c=>reply(c))).toBe('Custom wording\n\nB\n\nC\n\nDraft 3\n\nDraft 4');
  expect(reusable(next,old,'Merged paragraphs')).toEqual([]);
});

it('retries only the malformed section and rejects repeated omissions', async () => {
  const ask = vi.fn(async (c:string) => reply(c)).mockResolvedValueOnce('{"paragraphs":[]}');
  await narrate(sequence(10),[],ask);
  expect(ask).toHaveBeenCalledTimes(3);
  expect(JSON.parse(ask.mock.calls[1][0]).retry).toBeTruthy();
  await expect(narrate(sequence(3),[],async ()=>'{}')).rejects.toThrow(/did not match/);
});

it('uses the retained paragraph between disjoint changes as local context', async () => {
  const ask = vi.fn(async (context:string) => reply(context));
  await narrate(sequence(3), [{time:1,text:'Hand edited.'}], ask);
  expect(ask).toHaveBeenCalledTimes(2);
  expect(JSON.parse(ask.mock.calls[1][0]).previous).toEqual(['Draft 0','Hand edited.']);
});

it('uses the same structured output with a personal model', async () => {
  const send = vi.fn(async (_url:string, init:RequestInit) => {
    const body = JSON.parse(String(init.body));
    expect(body.response_format.json_schema.strict).toBe(true);
    return Response.json({choices:[{message:{content:reply(body.messages[1].content)}}]});
  });
  vi.stubGlobal('fetch',send);
  expect(await writeStory(graph,'test','personal',new AbortController().signal)).toBe('Draft 0\n\nDraft 1');
  expect(send).toHaveBeenCalledOnce();
});
