# TTNG Constructor

A visual editor for Time Track Narrative Graphs (ttng): drag narrative motifs onto a time-by-track grid, give the nodes attributes such as Topic and Entity, and see how they connect.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
```

On [Narrative Graph](https://narrative-graph.songhai.site), generation uses a hosted OpenAI model by default. News retrieves web sources. A short premise is expanded into prose before extraction. The Worker in `apps/graph-api` handles graph generation, contextual suggestions and draft writing. It limits generation to three requests per minute per IP and 50 per UTC day across the site. Store `OPENAI_API_KEY` as a Worker secret.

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

**New graph** accepts a one-sentence idea or an existing text. Auto checks introductory wording, line breaks, sentence count and length locally. Use exact text and Expand first override that choice without changing the input. News turns on web search explicitly and restores your previous mode when switched off. Press ⌘/Ctrl + Enter to submit. Tools reveals track controls, layouts, the legend and motif library.

All paths use the same extractor. Existing text takes one model call. Ideas and web searches take one additional call to prepare prose. Each event must match a contiguous quote in the text. Click a passage to edit the linked event or select the node to highlight its passage. Edits preserve the original, which stays in the tab and is not included in graph JSON. News links apply to the research summary as a whole.

**Write from graph** accepts a TTNG JSON file, the built-in example or the current graph. It first groups event text by time locally. Generate text sends the graph to the selected provider for a prose draft. Compare it against the events before copying or downloading it. The graph, inputs and draft survive reloads in the same tab when session storage is available. Export a copy before closing the tab. Use as source brings the draft back to New graph.

The writer groups events by time, keeping parallel events together. Short graphs normally take one call. Longer graphs split into up to five sections by length, branching and convergence. Each call gets the graph layout, the requested events, incoming parent events and up to two preceding paragraph excerpts. The shared daily quota is temporarily disabled. Set DISABLE_DAILY_QUOTA to "false" in the Worker configuration and redeploy to restore the 50-call UTC daily limit. Per-IP rate limiting remains active. Personal OpenRouter models must support structured JSON output.

After editing the graph, **Update draft** preserves matching paragraphs and rewrites changed columns and directly connected columns. **Rewrite all** starts over. Keep one paragraph per occupied time column, separated by blank lines. If the paragraph count no longer matches, only a full rewrite is offered. The writer checks the reported event IDs and time order and retries a malformed section once. Review factual accuracy with **Compare with graph events**.


### Next event

Select a node in Grid. Continue adds one event, Branch adds a parallel thread and Merge joins the nearest compatible thread at the same time. Dashed links preview the current linking rule. Choose Add to apply the proposal in a single undo step. Manual mode works without a model. The highlighted action is computed locally.

An AI request sends the direction, the parent and nearby event text and the proposed attributes. From source can also send the original passage and only accepts literal excerpts. A simple next sentence can be found locally. News search requires source links, which should be checked before accepting. Fiction allows invented events. Imported files default to manual mode unless they contain sources. Use the mode selector to switch explicitly.
