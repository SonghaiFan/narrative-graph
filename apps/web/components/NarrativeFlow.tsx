import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, X, Download, Copy, Upload, BookOpen, PencilLine } from 'lucide-react';
import { useGraphContext } from '../context/GraphContext';
import { DEFAULT_MODEL, SUGGESTED_MODELS, generateGraphFromPrompt } from '../services/ai';
import { plan, reusable, timeline } from '../services/narration';
import { assembleText, storyInput, writeStory } from '../services/story';
import { loadApiKey, saveApiKey, loadModel, saveModel } from '../utils/apiKey';
import { remember, restore } from '../utils/session';
import './narrative-flow.css';

export type Flow = 'start' | 'read' | 'write' | null;
const sample = 'At dawn, Mara found a sealed letter on the ferry. Across the bay, Leo waited for a message from his sister. When the ferry docked, Mara recognized Leo from the photograph inside. Together they followed the letter’s directions to the old lighthouse.';
const modes = {source: 'Paste text', news: 'Research a topic', fiction: 'Start with an idea'};
const hosted = location.origin === 'https://narrative-graph.songhai.site';

function Illustration({ reverse }: { reverse: boolean }) {
  return <svg viewBox="0 0 320 124" aria-hidden="true" className="flow-art">
    <g transform={`translate(${reverse ? 205 : 17} 15)`}>
      <rect x="4" y="4" width="90" height="90" fill="#e8e5df" />
      <rect width="90" height="90" fill="white" stroke="#ccc9c2"/>
      <path d="M13 16H48" stroke="#252525" strokeWidth="4"/>
      {[62,55,66,40,58,62,36].map((w,i)=><path key={i} d={`M13 ${29+i*8}h${w}`} stroke={i===1?'#4e79a7':i===5?'#d78226':'#b5b4af'} strokeWidth="2.5"/>)}
    </g>
    <path d="M137 62h42m-8-8 8 8-8 8" fill="none" stroke="#252525" strokeWidth="1.8"/>
    <g transform={`translate(${reverse ? 8 : 198} 29)`}>
      {[0,33,66].map(y=><path key={y} d={`M0 ${y}h114`} stroke="#cecdc7" strokeDasharray="2 3"/>)}
      <path d="M7 0H40L74 33H107M7 66H40L74 33M40 0H74L107 33M40 66H107" stroke="#404040" fill="none" strokeWidth="1.6"/>
      {[[7,0],[40,0],[74,0],[74,33],[107,33],[7,66],[40,66],[107,66]].map(([x,y])=><circle key={x+'-'+y} cx={x} cy={y} r="6" stroke="white" strokeWidth="1.5" fill={y===0?'#4e79a7':y===33?'#343434':'#ed9137'}/>)}
    </g>
  </svg>;
}

export function NarrativeFlow({ flow, change, loadExample, importFile }: {
  flow: Flow; change: (next: Flow) => void; loadExample: () => void; importFile: (file: File) => Promise<void>;
}) {
  const {graph, gridConfig, setGraphData, availableAttributes} = useGraphContext();
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const [mode, setMode] = useState<keyof typeof modes>('source');
  const [inputs, setInputs] = useState(()=>restore('inputs',{source: '', fiction: '', news: ''}));
  const [draft, setDraft] = useState<{graph: string; text: string; generated?: boolean} | null>(()=>restore('draft',null));
  useEffect(()=>remember('draft', draft), [draft]);
  useEffect(()=>remember('inputs', inputs), [inputs]);
  const fileInput = useRef<HTMLInputElement>(null);
  function start(next: keyof typeof modes) { setMode(next); go('read'); }
  const [personal, setPersonal] = useState(()=>!hosted || restore('personal',false));
  const [key, setKey] = useState(loadApiKey);
  const [model, setModel] = useState(() => loadModel() || DEFAULT_MODEL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [compare, setCompare] = useState(false);
  const [copied, setCopied] = useState(false);
  const input = inputs[mode];
  const current = flow === 'write' ? storyInput(graph) : null;
  const source = current ? JSON.stringify(current) : '';
  const assembled = flow === 'write' ? assembleText(graph) : '';
  const text = draft?.text ?? assembled;
  const changed = draft && draft.graph !== source;
  const keep = current && changed && draft.generated ? reusable(current, JSON.parse(draft.graph), text) : [];
  const partial = keep.length > 0;
  const affected = current ? timeline(current).length - keep.length : 0;
  const localUpdate = partial && !affected;
  const batches = current ? plan(current, partial ? keep : []).length : 0;
  const limit = mode === 'source' ? 12000 : 2000;

  useEffect(() => {
    const panel = dialog.current!;
    if (flow) {
      if (!panel.open) panel.showModal();
      panel.scrollTop = 0;
      panel.querySelector<HTMLElement>('h2')?.focus();
    } else panel.close();
    setError(''); setCopied(false); setCompare(false);
  }, [flow]);

  function go(next: Flow) {
    request.current?.abort();
    request.current = null;
    setBusy(false);
    change(next);
  }

  async function generate(update = false) {
    if (busy) return;
    if (flow === 'write' && draft && !window.confirm(update && localUpdate ? 'Remove the deleted paragraphs and keep the rest?' : update ? 'Rewrite affected paragraphs, including any edits in them? Other paragraphs will stay unchanged.' : 'Replace the current draft with a new version?')) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setError(''); setCopied(false);
    try {
      const token = personal ? key.trim() : null;
      if (flow === 'read') {
        const result = await generateGraphFromPrompt(input, availableAttributes, gridConfig.rows, gridConfig.cols,
          mode === 'news', token, model, fetch, mode === 'source', controller.signal);
        if (controller.signal.aborted) return;
        if (!result.nodes.length) throw new Error('No events found. Add a passage with specific actions.');
        setGraphData(result.nodes, result.sources, { organising: 'Topic', linking: 'Entity' }, mode, mode==='source' ? input : '');
        go(null);
      } else {
        const prose = update && localUpdate ? keep.map(p => p.text).join('\n\n')
          : await writeStory(graph, token, model, controller.signal, update ? keep : []);
        if (!controller.signal.aborted) { setDraft({graph: source, text: prose, generated:true}); setCompare(false); }
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }

  const writing = flow === 'write';
  const empty = writing && !graph.nodes.length && !draft;
  const example = mode === 'source' ? sample : mode === 'news' ? 'Research Elon Musk and Donald Trump’s interactions, including the Twitter reinstatement and the 2024 election endorsements.' : 'Two strangers each hold half a map. They meet on the last ferry of the night.';
  return <dialog ref={dialog} className={`flow-panel ${flow === 'start' ? 'flow-start' : ''}`} aria-labelledby="flow-title"
    onCancel={e => {e.preventDefault(); go(null);}}>
    {flow === 'start' ? <>
      <div className="flow-mast"><img src="/brand/ttng-wordmark.svg" alt="ttng"/><span>Time-Track Narrative Graph</span></div>
      <h2 id="flow-title" tabIndex={-1}>What are you starting with?</h2>
      {graph.nodes.length > 0 && <button className="resume" onClick={()=>go(null)}>Resume editing · {graph.nodes.length} events <ArrowRight/></button>}
      <div className="flow-paths">
        <section>
          <Illustration reverse={false}/>
          <h3>Understand a story</h3>
          <p>See events and connections on a timeline.</p>
          <button onClick={()=>start('source')}>Paste text <ArrowRight/></button>
          <button onClick={()=>start('news')}>Research a topic <ArrowRight/></button>
        </section>
        <section>
          <Illustration reverse/>
          <h3>Create a story</h3>
          <p>Shape a plot and turn it into a draft.</p>
          <button onClick={()=>start('fiction')}>Start with an idea <ArrowRight/></button>
          <button onClick={()=>fileInput.current?.click()}>Open a graph <Upload/></button>
          <input hidden ref={fileInput} type="file" accept=".json,application/json" onChange={async e=>{
            const file=e.target.files?.[0]; e.target.value='';
            if (file) try {await importFile(file); go(null);} catch {setError('Choose a TTNG graph JSON file with events.');}
          }}/>
        </section>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="flow-links">
        {graph.nodes.length ? <button onClick={()=>go('write')}><PencilLine/>Write from current graph</button> : <button onClick={()=>go(null)}><PencilLine/>Open blank editor</button>}
        {!graph.nodes.length && <button onClick={()=>{loadExample(); go(null);}}><BookOpen/>Explore an example</button>}
      </div>
    </> : flow && <>
      <header>
        <button aria-label="Choose a direction" onClick={()=>go('start')}><ArrowLeft/></button>
        <h2 id="flow-title" tabIndex={-1}>{writing ? 'Graph → Text' : modes[mode]}</h2>
        <button aria-label="Return to editor" onClick={()=>go(null)}><X/></button>
      </header>
      {empty ? <div className="flow-empty">
        <Illustration reverse/>
        <h3>Choose a graph to write from</h3>
        <label className="flow-primary"><Upload/>Import graph JSON<input type="file" accept=".json,application/json" onChange={async e=>{
          const file=e.target.files?.[0]; e.target.value='';
          if (file) try {await importFile(file); setError('');} catch {setError('Choose a TTNG graph JSON file with events.');}
        }}/></label>
        <button onClick={()=>{loadExample();setError('');}}><BookOpen/>Try Little Red Riding Hood</button>
        <button onClick={()=>go(null)}><PencilLine/>Build a graph in the editor</button>
      </div> : <>
        {!writing ? <>
          <div className="flow-modes">{(Object.keys(modes) as (keyof typeof modes)[]).map(m=>
            <button key={m} disabled={busy} aria-pressed={m===mode} onClick={()=>{setMode(m);setError('');}}>{modes[m]}</button>)}</div>
          <div className="flow-row"><label htmlFor="flow-input">{mode === 'source' ? 'Source text' : mode === 'news' ? 'Topic to research' : 'Story idea'}</label>
            <button disabled={busy} onClick={()=>{if (!input || window.confirm('Replace the current input with the example?')) setInputs({...inputs,[mode]:example});}}>Use example</button></div>
          <textarea id="flow-input" value={input} disabled={busy} maxLength={limit} onChange={e=>setInputs({...inputs,[mode]:e.target.value})}
            placeholder={mode==='source' ? 'Paste your text here. TTNG will extract the events without adding new ones.' : example}/>
          <div className="flow-row"><small>{mode==='news' ? 'Search the web and include sources.' : mode==='source' ? 'Extract up to 18 events from your text.' : 'Invent a story from your idea.'}</small><small>{input.length.toLocaleString()} / {limit.toLocaleString()}</small></div>
          {!!graph.nodes.length && <p>Generating replaces the current graph. Undo restores it.</p>}
        </> : <>
          <div className="flow-row"><label htmlFor="flow-text">{draft ? 'Your draft' : 'Events in time order'}</label>
            <small>{graph.nodes.length} events · {graph.edges.length} links</small></div>
          {draft && assembled && <details open={compare} onToggle={e=>setCompare(e.currentTarget.open)} className="flow-original">
            <summary>Compare with graph events</summary><div>{assembled}</div>
          </details>}
          <textarea id="flow-text" className="flow-prose" value={text} readOnly={busy} placeholder="Add text to your graph’s events before generating a draft."
            onChange={e=>{setDraft({generated:draft?.generated,graph:draft?.graph ?? source,text:e.target.value});setCopied(false);}}/>
          <p aria-live="polite">{partial
            ? localUpdate ? 'Remove deleted events from the draft locally.'
              : `Update ${affected} ${affected === 1 ? 'paragraph' : 'paragraphs'} and keep ${keep.length} unchanged. `
            : changed ? 'Graph changed. Review your draft before replacing it. ' : ''}
            {batches > 1 && `Planned in ${batches} sections.`}</p>
          <div className="flow-row">
            {partial && <button disabled={busy || (personal && (!key.trim() || !model.trim()))} onClick={()=>generate()}>Rewrite all</button>}
            <button disabled={!text.trim()} onClick={async()=>{try {await navigator.clipboard.writeText(text);setCopied(true);} catch {setError('Select the draft and copy it manually.');}}}><Copy/>{copied?'Copied':'Copy'}</button>
            <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`} download="ttng-story.txt"><Download/>Download .txt</a>
          </div>
        </>}
        {hosted && <label className="flow-key"><input type="checkbox" checked={personal} disabled={busy} onChange={e=>{remember('personal',e.target.checked);setPersonal(e.target.checked);}}/>Use my own OpenRouter key</label>}
        {personal && <div className="flow-credentials">
          <input type="password" aria-label="OpenRouter API key" autoComplete="off" placeholder="OpenRouter API key" value={key} onChange={e=>{setKey(e.target.value);saveApiKey(e.target.value);}}/>
          <input list="ttng-models" aria-label="OpenRouter model" value={model} onChange={e=>{setModel(e.target.value);saveModel(e.target.value);}}/>
          <datalist id="ttng-models">{SUGGESTED_MODELS.map(m=><option key={m} value={m}/>)}</datalist>
        </div>}
        <small>Generate sends {writing?(partial?'events, links and retained paragraphs':'the graph’s events and links'):'your text'} to {personal?'OpenRouter':'OpenAI'}.</small>
        <footer>
          {writing && text.trim() ? <button disabled={busy} onClick={()=>{
              if (inputs.source && inputs.source!==text && !window.confirm('Replace the existing source text with this draft?')) return;
              setMode('source');setInputs({...inputs,source:text});go('read');
            }}>Use as source <ArrowRight/></button>
          : <button onClick={()=>go(null)}>Back to editor</button>}
          <button className="flow-primary" disabled={busy || (personal && !(writing && localUpdate) && (!key.trim() || !model.trim())) || (writing ? !assembled : !input.trim() || input.length>limit)}
            onClick={()=>generate(!!partial)}>{busy ? 'Generating…' : partial ? 'Update draft' : writing ? 'Generate text' : mode==='news' ? 'Search and map' : mode==='fiction' ? 'Create story graph' : 'Map events'}<ArrowRight/></button>
        </footer>
      </>}
      {error && <p role="alert">{error}</p>}
    </>}
  </dialog>;
}
