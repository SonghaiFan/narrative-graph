import { expect, it } from 'vitest';
import { inferIntent, restoreComposer, resolveMode } from '../utils/compose';

it('keeps a short premise in fiction, even when pasted', () => {
  expect(inferIntent('两位陌生人各持半张地图。')).toBe('fiction');
  expect(inferIntent('An astronaut finds a letter. It is dated tomorrow.')).toBe('fiction');
});
it('maps existing passages without inventing new events', () => {
  expect(inferIntent('风停了。船靠岸了。码头却空无一人。')).toBe('source');
  expect(inferIntent('First paragraph.\nSecond paragraph.')).toBe('source');
  expect(inferIntent('a'.repeat(261))).toBe('source');
});
it('never sends a topic to web search by inference', () => {
  expect(inferIntent('Search the news for the latest election results')).toBe('fiction');
});

it('uses explicit creative and source cues before length', () => {
  expect(inferIntent('请帮我写一个故事。\n小林搭上渡船。\n船不见了。')).toBe('fiction');
  expect(inferIntent('原文：船靠岸了。')).toBe('source');
});
it('restores a manual override after news search and supports old saved drafts', () => {
  const draft = {input:'Two friends', choice:'source' as const};
  expect(resolveMode({...draft,search:true})).toBe('news');
  expect(resolveMode({...draft,search:false})).toBe('source');
  const old = restoreComposer({input:'A topic',choice:'news'});
  expect(resolveMode(old)).toBe('news');
  expect(resolveMode({...old,search:false})).toBe('fiction');
  expect(old.input).toBe('A topic');
});

import { matchPassages } from '../utils/passages';
it('links original quotes after edits and keeps unmatched text and repeated phrases intact',()=>{
  const nodes = ['a','b','c'].map(id=>({id,time:0,track:0,attributes:{},content:'Changed.'}));
  const text = 'One. Two. One.';
  const parts = matchPassages(text,nodes,{a:'One.',b:'One.',c:'Two.'});
  expect(parts.map(p=>p.text).join('')).toBe(text);
  expect(parts.flatMap(p=>p.node?[p.node.id]:[])).toEqual(['a','c','b']);
});
