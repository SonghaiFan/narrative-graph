import { expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EdgeLayer } from '../components/GraphVisual';
import { computeCytoscapeEdges } from '../utils/graphUtils';

it.each([[0, 0, '#000000'], [1, 2, '#000000'], [2, 1, '#000000'], [0, 2, '#a3a3a3'], [4, 1, '#a3a3a3']] as const)(
  'colors row %i to row %i consistently across views', (from, to, color) => {
    const nodes = [from, to].map((track, time) => ({ id: String(time), time, track, content: '', attributes: {} }));
    const edges = computeCytoscapeEdges(nodes, [{ id: 'edge', sourceId: '0', targetId: '1' }]);
    expect(edges[0].data.stroke).toBe(color);
    const svg = renderToStaticMarkup(createElement(EdgeLayer, {
      width: 600, height: 600, edges: [{ id: 'edge', source: { x: 0, y: from }, target: { x: 1, y: to } }],
    }));
    expect(svg).toContain(`stroke="${color}"`);
    expect(svg).toContain(`marker-end="url(#edge-arrow-${color.slice(1)})"`);
  }
);
