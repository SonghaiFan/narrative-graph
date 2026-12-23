import { expect, it } from 'vitest';
import { propose, nextPassage, type Action } from '../utils/continuation';
import { checkSuggestion } from '../services/suggest';
import { computeEdges } from '../utils/computeEdges';
import { assignTracks } from '../utils/structure';

const a = {id:'a',time:0,track:0,attributes:{Topic:['A'],Entity:['Ann']},content:'小雨打开信封。'};
const b = {id:'b',time:0,track:1,attributes:{Topic:['B'],Entity:['Leo']}};
const graph = {nodes:[a,b], edges:[]};
const option = (action:Action) => propose(graph,a,action,['A','B'],'Topic','Entity','share');

it('previews both branches and the same connections after assigning tracks',()=>{
  const p = option('Branch');
  if(typeof p==='string') throw Error(p);
  expect(p.nodes.map(n=>n.track)).toEqual([0,2]);
  const labels = ['A','B','New thread'];
  const nodes = assignTracks([...graph.nodes,...p.nodes],'Topic',labels,labels);
  expect(computeEdges(nodes,'Entity',2)).toEqual(p.links);
  expect(p.links).toHaveLength(2);
  expect(graph.nodes).toHaveLength(2);
});
it('joins two parallel events and blocks non-matching equal predicates',()=>{
  const p=option('Merge');
  if(typeof p==='string') throw Error(p);
  expect(p.links.map(l=>l.sourceId)).toEqual(['a','b']);
  expect(propose(graph,a,'Merge',['A','B'],'Topic','Entity','equal')).toMatch(/compatible/);
});
it('does not overwrite an occupied cell',()=>{
  const used={...a,id:'x',time:1};
  const g={...graph,nodes:[a,used]};
  expect(propose(g,a,'Continue',['A'],'Topic','Entity','share')).toMatch(/occupied/);
  expect(propose(g,a,'Branch',['A'],'Topic','Entity','share')).toMatchObject({nodes:[{track:1}]});
});
it('offers only a new, unambiguous source sentence',()=>{
  const passage='小雨打开信封。信封里装着一张旧照片。照片背面写着日期。';
  expect(nextPassage(passage,graph,a)).toBe('信封里装着一张旧照片。');
  expect(nextPassage(passage+passage,graph,a)).toBe('');
});
it('rejects speculative source events, uncited news and incomplete branches',()=>{
  expect(()=>checkSuggestion(['invented'],1,'source','passage',[])).toThrow();
  expect(()=>checkSuggestion(['claim'],1,'news','',[])).toThrow();
  expect(()=>checkSuggestion(['one'],2,'fiction','',[])).toThrow();
  expect(checkSuggestion(['one','two'],2,'fiction','',[])).toEqual(['one','two']);
});
