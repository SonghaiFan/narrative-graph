import type { NarrativeGraph } from '../types';
import { OPENROUTER_URL } from './ai';

import { narrate, writingInstructions, proseFormat, type Paragraph } from './narration';

export function storyInput(graph: NarrativeGraph) {
  const ordered = [...graph.nodes].sort((a,b) => a.time - b.time || a.track - b.track);
  const ids = new Map(ordered.map((node,i) => [node.id, i]));
  return {
    events: ordered.map(({time,track,content,attributes}, id) => ({
      id, time, track, content: content?.trim() || '', attributes,
    })),
    links: graph.edges.filter(e => ids.has(e.sourceId) && ids.has(e.targetId))
      .map(e => [ids.get(e.sourceId), ids.get(e.targetId)]),
  };
}

export function assembleText(graph: NarrativeGraph) {
  const paragraphs = new Map<number, string[]>();
  for (const event of storyInput(graph).events) {
    if (!event.content) continue;
    const group = paragraphs.get(event.time) ?? [];
    group.push(event.content);
    paragraphs.set(event.time, group);
  }
  return [...paragraphs.values()].map(lines => lines.join(' ')).join('\n\n');
}

export async function writeStory(graph: NarrativeGraph, key: string | null, model: string, signal: AbortSignal, keep: Paragraph[] = []) {
  const input = storyInput(graph);
  async function send(body: object) {
    signal.throwIfAborted();
    const response = await fetch(key === null ? 'https://narrative-api.songhai.site/write' : OPENROUTER_URL, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', ...(key !== null && { Authorization: 'Bearer ' + key.trim() }) },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => null);
    const text = key === null ? result?.text : result?.choices?.[0]?.message?.content;
    if (!response.ok || !text?.trim()) throw new Error(result?.error?.message || result?.error || 'Unable to write a draft. Try again.');
    return text.trim() as string;
  }
  if (key === null) return send(keep.length ? {...input, keep} : input);
  const {type, ...json_schema} = proseFormat;
  return narrate(input, keep, context => send({model, response_format:{type, json_schema}, messages:[
    {role:'system',content:writingInstructions}, {role:'user',content:context},
  ]}));
}
