import React, {useEffect, useRef, useState} from 'react';
import { useGraphContext } from '../context/GraphContext';
import { actions, propose, nextPassage, type Proposal, type Origin } from '../utils/continuation';
import { suggest } from '../services/suggest';
import type { NarrativeNode, Source } from '../types';

type Props = { node: NarrativeNode; preview: (p: Proposal | null)=>void; select: (id:string)=>void };

export function NextEvent({node,preview,select}: Props) {
  const {graph, origin, sourceText, activeAttribute, linkingAttribute, linkingPredicate, visibleRowLabels, rowLabelMap, appendEvents} = useGraphContext();
  const [proposal, setProposal] = useState<Proposal|null>(null);
  const [mode,setMode] = useState<Origin>(origin);
  const [texts,setTexts] = useState<string[]>([]);
  const [sources,setSources] = useState<Source[]>([]);
  const [direction,setDirection] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const request = useRef<AbortController|null>(null);
  useEffect(()=>()=>{request.current?.abort();preview(null);},[preview]);
  useEffect(() => {
    if (proposal) cancel();
  }, [graph, activeAttribute, linkingAttribute, linkingPredicate]);
  const options = actions.map(action=>propose(graph,node,action,visibleRowLabels,activeAttribute,linkingAttribute,linkingPredicate));
  const recommended = typeof options[2] !== 'string' && options[2].parents.every(parent =>
    graph.edges.some(e=>e.targetId===parent.id && graph.edges.some(other=>other.sourceId===e.sourceId && other.targetId!==parent.id)))
      ? 'Merge' : typeof options[0] !== 'string' ? 'Continue' : 'Branch';
  const cancel = () => {
    request.current?.abort();
    setBusy(false);
    setProposal(null);preview(null);setError('');setSources([]);
  };
  async function start(p:Proposal, retry = false) {
    cancel();
    setProposal(p);preview(p);setTexts(p.nodes.map(()=>''));
    if (mode==='manual') return;
    if (!retry && !direction.trim() && mode==='source' && p.action==='Continue') {
      const sentence = nextPassage(sourceText,graph,node);
      if (sentence) { setTexts([sentence]); return; }
    }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const result = await suggest(p,graph,mode,sourceText,direction,controller.signal);
      if (!controller.signal.aborted) {setTexts(result.events);setSources(result.sources);}
    } catch(e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Try again.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  function accept() {
    if (!proposal) return;
    const nodes = proposal.nodes.map((n,i)=>({...n,id:crypto.randomUUID(),content:texts[i].trim()}));
    appendEvents(nodes,sources);
    cancel();select(nodes[0].id);
  }
  const allowed = !busy && texts.every(t=>t.trim()) && (mode!=='news'||sources.length>0)
    && (mode!=='source'||texts.every(t=>sourceText.includes(t.trim())));
  const invalidSource = mode==='source' && !allowed && !busy && texts.some(t=>t.trim() && !sourceText.includes(t.trim()));
  const disabled = rowLabelMap[activeAttribute]?.length !== visibleRowLabels.length;
  return <section className="next-event">
    <div><strong>Next event</strong>
      <select aria-label="Suggestion mode" value={mode} onChange={e=>{cancel();setMode(e.target.value as Origin);}}>
        {sourceText && <option value="source">From source</option>}
        <option value="news">News search</option>
        <option value="fiction">Fiction</option>
        <option value="manual">Manual</option>
      </select>
    </div>
    {disabled ? <p>Show hidden tracks to preview connections.</p> : <>
      {mode!=='manual' && !proposal && <input aria-label="Optional direction" maxLength={400} value={direction} placeholder="Optional direction or detail…" onChange={e=>setDirection(e.target.value)}/>}
      <div>{actions.map((action,i)=>{
        const p = options[i];
        return <button key={action} disabled={busy || typeof p==='string'} data-recommended={!proposal && action===recommended} title={typeof p==='string' ? p : undefined} aria-pressed={proposal?.action===action} onClick={()=>{
          if (typeof p !== 'string') void start(p);
        }}>{action}</button>;
      })}</div>
      {!proposal && typeof options[0] === 'string' && <p>{options[0]}</p>}
      {!proposal && <p>{mode==='manual' ? 'Choose a shape, then type your next event.' :
        mode==='news' ? 'Search for a follow-up. Review sources before adding.' :
        mode==='source' ? 'Find another passage in the original text.' : 'AI will suggest a fictional next event.'}</p>}
      {proposal && <>
        <p role="status">{busy ? 'Looking for a continuation…' :
          `${proposal.parents.map(n=>n.label).join(' + ')} → ${proposal.nodes.length} new event${proposal.nodes.length===1?'':'s'} · ${proposal.links.length} links`}</p>
        {proposal.nodes.map((n,i)=><div key={i} style={{display:'block'}}>
          <small>{n.attributes[activeAttribute]?.[0]} · {n.attributes[linkingAttribute]?.join(', ')}</small>
        </div>)}
        {!busy && texts.map((text,i)=><textarea key={i} rows={2} aria-label={'Next event '+(i+1)}
          placeholder={mode==='source'?'Paste an exact passage':'What happens next?'} value={text} readOnly={mode==='news'}
          onChange={e=>setTexts(texts.map((v,j)=>i===j?e.target.value:v))}/>)}
        {invalidSource && <p role="alert">Use an exact quote from the original text.</p>}
        {!!sources.length && <details><summary>Review {sources.length} sources</summary>
          {sources.map(s=><a key={s.uri} href={s.uri} target="_blank" rel="noreferrer">{s.title}</a>)}</details>}
        <div><button onClick={cancel}>Cancel</button>
          {!busy && mode!=='manual' && <button onClick={()=>start(proposal,true)}>Retry</button>}
          {!busy && <button disabled={!allowed} className="accept" onClick={accept}>Add {texts.length===1?'event':'both'}</button>}
        </div>
      </>}
      {error && <p role="alert">{error}</p>}
    </>}
  </section>;
}
