import { NARRATIVE_MOTIFS } from '../constants';
import type { NarrativeGraph, NarrativeNode } from '../types';
import { computeEdges } from './computeEdges';
import { LINK_PREDICATES, type LinkPredicateName } from './linkPredicates';

export const actions = ['Continue','Branch','Merge'] as const;
export type Action = typeof actions[number];
export type Origin = 'fiction' | 'source' | 'news' | 'manual';
export type Proposal = {action: Action; parents: NarrativeNode[]; nodes: NarrativeNode[]; links: NarrativeGraph['edges']};

export function propose(graph: NarrativeGraph, anchor: NarrativeNode, action: Action, labels: string[],
    axis: string, link: string, predicate: LinkPredicateName): Proposal | string {
  const time = anchor.time + 1;
  const values = anchor.attributes[link] ?? [];
  if (!values.length) return `Add a ${link} to this event first.`;
  const parents = [anchor];
  const next = graph.nodes.filter(n => n.time === time && n.track >= 0);
  const free = (track: number) => !next.some(n => n.track === track);
  const outgoing = next.filter(n => LINK_PREDICATES[predicate](values,n.attributes[link] ?? []));
  let tracks = [anchor.track];
  let motif = 'linear';
  if (action === 'Merge') {
    if (axis === link) return 'Choose different track and link attributes to merge.';
    const other = graph.nodes.filter(n => n.time === anchor.time && n.track >= 0 && n.track !== anchor.track &&
      n.attributes[link]?.length && (predicate === 'share' || LINK_PREDICATES.equal(values,n.attributes[link])))
      .sort((a,b) => Math.abs(a.track-anchor.track)-Math.abs(b.track-anchor.track))[0];
    if (!other) return 'Merge needs a compatible event on another track at this time.';
    parents.push(other);
    if (!free(anchor.track)) tracks = [other.track];
    motif = Math.abs(anchor.track-other.track) === 1 ? 'sharp_merge' : 'wide_merge';
  }
  if (action === 'Branch') {
    if (axis === link) return 'Choose different track and link attributes to branch.';
    const side = labels.length;
    tracks = outgoing.length ? [side] : [anchor.track,side];
    motif = Math.abs(anchor.track-side) === 1 ? 'sharp_branch' : 'wide_branch';
  }
  if (tracks.some(t => !free(t))) return 'The next cell is occupied. Choose the last event or move its neighbor.';
  const inherited = [...new Set(parents.flatMap(n => n.attributes[link]))];
  let branch = 'New thread';
  for (let i=2; labels.includes(branch); i++) branch = 'New thread ' + i;
  const nodes = tracks.map((track,i) => ({
    id: 'preview-' + i, time, track, content: '',
    motifSource: NARRATIVE_MOTIFS.find(m => m.id === motif)!.name,
    attributes: { [axis]: [labels[track] || branch], [link]: inherited },
  }));
  const links = computeEdges([...graph.nodes,...nodes],link,time+2,predicate)
    .filter(e => nodes.some(n => n.id === e.targetId || n.id === e.sourceId));
  return {action,parents,nodes,links};
}

// A literal next sentence is a useful zero-request default for a pasted passage.
export function nextPassage(source: string, graph: NarrativeGraph, parent: NarrativeNode) {
  const text = parent.content?.trim();
  if (!text || source.indexOf(text) < 0 || source.indexOf(text) !== source.lastIndexOf(text)) return '';
  const rest = source.slice(source.indexOf(text)+text.length).trimStart();
  const sentence = rest.match(/^.*?(?:[。！？]|[.!?](?=\s|$)|\n|$)/u)?.[0].trim();
  if (!sentence || graph.nodes.some(n => n.content?.includes(sentence))) return '';
  return sentence;
}
