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

## Two ways to start

**Text → Graph** extracts events from a passage of up to 12,000 characters. Each extracted event must match a passage in the original. Creative fiction and news search remain separate options.

**Graph → Text** accepts a TTNG JSON file, the built-in example or the current graph. It first groups event text by time locally. Generate text sends the graph to the selected provider for a prose draft. Compare it against the events before copying or downloading it. Drafts live in the current tab until reload. Use as source brings the draft back to Text → Graph.

The writer groups events by time, keeping parallel events together. Short graphs normally take one call. Longer graphs split into up to five sections by length, branching and convergence. Each call gets the graph layout, the requested events, incoming parent events and up to two preceding paragraph excerpts. The hosted service counts each model call against its daily quota. Personal OpenRouter models must support structured JSON output.

After editing the graph, **Update draft** preserves matching paragraphs and rewrites changed columns and directly connected columns. **Rewrite all** starts over. Keep one paragraph per occupied time column, separated by blank lines. If the paragraph count no longer matches, only a full rewrite is offered. The writer checks the reported event IDs and time order and retries a malformed section once. Review factual accuracy with **Compare with graph events**.
