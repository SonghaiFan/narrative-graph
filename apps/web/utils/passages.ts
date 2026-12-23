import type { NarrativeNode } from '../types';

// Match original quotations, even after the node has been edited or moved.
export function matchPassages(source:string,nodes:NarrativeNode[],quotes:Record<string,string>) {
  const pieces: {text:string; node?:NarrativeNode}[] = [];
  const spans: {start:number;end:number;node:NarrativeNode}[] = [];
  for (const node of nodes) {
    const text = quotes[node.id] ?? node.content?.trim();
    if (!text) continue;
    let start = source.indexOf(text);
    while (start>=0 && spans.some(s=>start<s.end && start+text.length>s.start))
      start = source.indexOf(text,start+1);
    if (start>=0) spans.push({start,end:start+text.length,node});
  }
  let cursor=0;
  for (const {start,end,node} of spans.sort((a,b)=>a.start-b.start)) {
    if (start>cursor) pieces.push({text:source.slice(cursor,start)});
    pieces.push({node,text:source.slice(start,end)});
    cursor=end;
  }
  if (cursor<source.length) pieces.push({text:source.slice(cursor)});
  return pieces;
}
