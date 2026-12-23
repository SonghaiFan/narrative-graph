import { describe, expect, it } from 'vitest';
import { extractGraph } from '../services/ai';
import { computeEdges } from '../utils/computeEdges';

function event(content: string, topic = 'Design', entity = 'Alex', simultaneityQuote = '') {
  return { content, time: 0, track: 0, simultaneityQuote, attributes: { Entity: [entity], Topic: [topic] } };
}

describe('search timeline', () => {
  it('recovers ten collapsed milestones in passage order without rewriting quotes or losing links', () => {
    const nodes = Array.from({length: 10}, (_, i) =>
      event(`${2000+i}: Alex released version ${i}.`, i % 2 ? 'Releases' : 'Design', i % 2 ? ' ALEX ' : 'Alex'));
    const source = nodes.map(n => n.content).join('\n');
    const graph = extractGraph({nodes: [...nodes].reverse().concat(nodes[0])}, source, true);
    expect(graph.map(n => n.time)).toEqual([0,1,2,3,4,5,6,7,8,9]);
    expect(graph.map(n => n.content)).toEqual(nodes.map(n => n.content));
    expect(graph.map(n => n.track)).toEqual([0,1,0,1,0,1,0,1,0,1]);
    expect(computeEdges(graph, 'Entity', 10)).toHaveLength(9);
  });

  it('keeps supported parallel events and separates unrelated names and unsupported simultaneity', () => {
    const nodes = [event('Alex arrived.'), event('Meanwhile, Alexa left.', 'Travel', 'Alexa', 'Meanwhile'),
      event('Alex returned.', 'Design', 'Alex', 'At the same time')];
    const graph = extractGraph({nodes}, nodes.map(n => n.content).join(' '), true);
    expect(graph.map(n => n.time)).toEqual([0,0,1]);
    expect(graph[1].attributes.Entity).toEqual(['Alexa']);
  });

  it('rejects overlapping simultaneous events on the same topic', () => {
    const nodes = [event('A.'), event('Meanwhile B.', 'Design', 'Ben', 'Meanwhile')];
    expect(() => extractGraph({nodes}, 'A. Meanwhile B.', true)).toThrow(/overlap/);
  });

  it('leaves existing text and fiction coordinates intact', () => {
    const nodes = [event('A.'), event('B.')];
    expect(extractGraph({nodes}, 'A. B.', false).map(n => n.time)).toEqual([0,0]);
  });
});
