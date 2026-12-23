# TTNG Constructor

A visual editor for Time Track Narrative Graphs (ttng): drag narrative motifs onto a time-by-track grid, give the nodes attributes such as Topic and Entity, and see how they connect.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
```

On [Narrative Graph](https://narrative-graph.songhai.site), AI Generate uses a hosted OpenAI model by default. Real News searches the web and returns sources. Creative Fiction skips search. The Worker in `apps/graph-api` accepts only the prompt, grid size and mode. It limits generation to three requests per minute per IP and 50 per UTC day across the site. Store `OPENAI_API_KEY` as a Worker secret.

For local development or other models, use your own [OpenRouter](https://openrouter.ai) key. The tab keeps it in session storage and sends it only to OpenRouter. The browser remembers your model ID across visits.

## Tracks

Tracks are edited beside the graph. Hover a track name to get its controls: drag the handle to reorder, the eye hides the track (it then appears under the graph as a chip to show it again), the bin deletes it. The name itself is editable. Nodes stay with their track when it moves.

## Check

```bash
npm run typecheck
npm test
npm run build
```

## Files

The **JSON** button downloads `narrative_graph.json` and **Import** reads it back; [../../schema/graph-file.schema.json](../../schema/graph-file.schema.json) describes the file. Edges are not saved, because the editor derives them from the nodes ([utils/computeEdges.ts](utils/computeEdges.ts)). To write the chapters of an exported graph, see `python -m ttng_story` in [../../python/README.md](../../python/README.md).
