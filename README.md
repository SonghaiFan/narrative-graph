<h1 align="center">
  <a href="https://narrative-graph.songhai.site">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/brand/lockup-dark.svg" />
      <img src=".github/brand/lockup-light.svg" width="170" alt="ttng" />
    </picture>
  </a>
</h1>

<p align="center"><b>Time Track Narrative Graph</b></p>

<p align="center">时间–轨道叙事图</p>

<p align="center">
  <a href="https://narrative-graph.songhai.site">Live editor / 在线编辑器</a> ·
  <a href="#running-the-pieces-today--现在怎么运行">Run it / 运行</a> ·
  <a href="python/README.md">Python engine / Python 引擎</a> ·
  <a href="docs/THESIS.md">Thesis notes / 论文对照</a>
</p>

![The ttng editor with the Little Red Riding Hood example on three tracks.](.github/brand/screenshot.jpg)

Design a story as a graph, then let an LLM write it. ttng stands for Time Track Narrative Graph: a narrative laid out on a time-by-track grid. The repository is called `narrative-graph`.

先把故事设计成一张图，再让大语言模型把它写出来。ttng 是 Time Track Narrative Graph 的缩写：把叙事排布在“时间 × 轨道”的网格上。仓库名是 `narrative-graph`。

A narrative is laid out on a **time × track grid**, where tracks are topics or entities. Nodes are story beats, edges connect beats that share an attribute, and nine reusable **motifs** (Linear, Arch, Ladder, EarlyTurn, LateTurn, SharpBranch, WideBranch, SharpMerge, WideMerge) describe how a plot moves between tracks.

叙事排布在 **时间 × 轨道网格** 上，轨道是话题或实体。节点是故事节拍，边连接共享某个属性的节拍；九种可复用的 **母题（motif）**（Linear、Arch、Ladder、EarlyTurn、LateTurn、SharpBranch、WideBranch、SharpMerge、WideMerge）描述情节如何在轨道之间移动。

> **Status: early.** Three earlier projects were merged here with their git history intact and are being joined step by step ([docs/REFACTOR.md](docs/REFACTOR.md)). The editor's JSON file goes through the Python writer and back (`python -m ttng_story`); there is no button for it yet, and the writer has never been run against the live OpenAI API. See [docs/MIGRATION.md](docs/MIGRATION.md) for what came from where.
>
> **状态：早期。** 三个更早的项目连同 git 历史一起合并到了这里，正在一步步整合（[docs/REFACTOR.md](docs/REFACTOR.md)）。编辑器导出的 JSON 可以交给 Python 写作器处理再导回（`python -m ttng_story`）；目前还没有对应的按钮，写作器也还没有接真实的 OpenAI API 跑过。各部分的来源见 [docs/MIGRATION.md](docs/MIGRATION.md)。

## Layout / 目录结构

| Path / 路径 | What it is / 内容 | Came from / 来源 |
| --- | --- | --- |
| [apps/web](apps/web) | Graph editor: drag motifs onto the grid, DAG and force views, undo/redo, AI graph generation through OpenRouter (React 19, Vite, Cytoscape)<br>图编辑器：把母题拖到网格上，DAG 和力导向视图，撤销/重做，通过 OpenRouter 用 AI 生成图（React 19、Vite、Cytoscape） | `ttng-constructor` |
| [python](python) | Generation engine: narrative structure → aligned themes, entities and time periods → LLM writes one chapter per node<br>生成引擎：叙事结构 → 对齐的主题、实体和时间段 → 大语言模型为每个节点写一章 | `gpt_storytale` |
| [legacy/gpt_storyteller](legacy/gpt_storyteller) | Earlier pipeline. Kept only to lift cartographer, journalist and graph code into `python/`, then to be deleted<br>更早的流水线。只为把 cartographer、journalist 和图相关代码迁到 `python/` 而保留，之后会删除 | `gpt_storyteller` |
| [schema](schema) | The graph, graph-file and story JSON Schemas, with the fixtures both test suites read<br>图、图文件和故事的 JSON Schema，以及两套测试共用的测试数据 | – |
| [examples](examples) | A finished sample: Little Red Riding Hood, nine chapters on three tracks (load it from the editor's left panel)<br>一个完成的示例：小红帽，三条轨道上的九章（可在编辑器左侧面板加载） | – |
| [docs](docs) | Notes, including [how the code maps to the thesis](docs/THESIS.md)<br>笔记，包括[代码与论文的对应关系](docs/THESIS.md) | – |

## Running the pieces today / 现在怎么运行

Web editor:

网页编辑器：

```bash
cd apps/web
npm install
npm run dev    # the AI dialog asks for your own OpenRouter key; none is needed to edit
```

Python engine: see [python/README.md](python/README.md).

Python 引擎：见 [python/README.md](python/README.md)。

## License / 许可

[MIT](LICENSE). The repository was called `gpt_storytale` until it was renamed to `SonghaiFan/narrative-graph`; the old address redirects.

[MIT](LICENSE)。仓库在改名为 `SonghaiFan/narrative-graph` 之前叫 `gpt_storytale`；旧地址会自动跳转。

---

<!-- series-footer:start -->

<p align="center">
<a href="https://github.com/SonghaiFan/narrative-graph"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/ttng.svg" width="32" height="32" alt="ttng" title="ttng" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/cytocausal"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/cytocausal.svg" width="32" height="32" alt="cytocausal" title="cytocausal" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/aethel"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/aethel.svg" width="32" height="32" alt="Aethel" title="Aethel" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/visdelta"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/visdelta.svg" width="32" height="32" alt="VisDelta" title="VisDelta" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/syuze"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/syuze.svg" width="32" height="32" alt="syuze" title="syuze" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/news-metro"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/news-metro.svg" width="32" height="32" alt="News Metro" title="News Metro" /></a>
</p>

<p align="center"><a href="https://github.com/SonghaiFan/access">Access</a> · <a href="https://github.com/SonghaiFan/perspectiva">Perspectiva</a></p>

<p align="center"><sub>Frank series · Made by <a href="https://github.com/SonghaiFan">Songhai Fan</a></sub></p>

<!-- series-footer:end -->

<p align="right">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/frank-signature-dark.svg" />
    <img src=".github/brand/frank-signature-light.svg" width="72" alt="Frank" />
  </picture>
</p>
