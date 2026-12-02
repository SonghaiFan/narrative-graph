<h1 align="center">
  <a href="https://narrative-graph.songhai.site">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/brand/lockup-dark.svg" />
      <img src=".github/brand/lockup-light.svg" width="170" alt="ttng" />
    </picture>
  </a>
</h1>

<p align="center"><b>Time-by-track narrative graph editor and Python LLM story generation engine.</b></p>

<p align="center">时间–轨道叙事图编辑器与 Python 大模型故事生成引擎。</p>

<p align="center">
  <a href="https://narrative-graph.songhai.site">Live / 在线访问</a> ·
  <a href="https://github.com/SonghaiFan/narrative-graph/issues">Issues</a> ·
  <a href="python/README.md">Python Engine / Python 引擎</a> ·
  <a href="docs/THESIS.md">Docs / 论文对照</a>
</p>

![The ttng editor with the Little Red Riding Hood example on three tracks.](.github/brand/screenshot.jpg)

ttng (Time Track Narrative Graph) models stories as nodes and motifs on a time-by-track grid, paired with a Python generation pipeline that turns exported graph JSON into chaptered text. Visit the [live editor](https://narrative-graph.songhai.site) to try the interface directly; see [`docs/REFACTOR.md`](docs/REFACTOR.md) and [`docs/MIGRATION.md`](docs/MIGRATION.md) for current integration status.

ttng（Time Track Narrative Graph）将故事建模为时间–轨道网格上的节点与母题，并配套 Python 生成流水线，把导出的图 JSON 转化为分章文本。产品体验请直接访问[在线编辑器](https://narrative-graph.songhai.site)；当前合并与重构进度见 [`docs/REFACTOR.md`](docs/REFACTOR.md) 和 [`docs/MIGRATION.md`](docs/MIGRATION.md)。

## Quick Start / 本地运行

Prerequisites: Node.js 22+ and npm for the web editor; Python 3.13+ for the optional story generation engine.

前置环境：运行网页编辑器需要 Node.js 22+ 与 npm；运行可选的 Python 故事生成引擎需要 Python 3.13+。

```bash
git clone https://github.com/SonghaiFan/narrative-graph.git
cd narrative-graph/apps/web
npm ci
npm run dev
```

Open `http://localhost:3000`. No API key is needed to edit graphs; the AI graph generator prompts for a user-supplied OpenRouter key in the browser.

打开 `http://localhost:3000`。编辑叙事图无需任何 API Key；AI 构图弹窗会在浏览器中要求输入你自己的 OpenRouter 密钥。

To set up the Python engine (`python/.env-template` defines `OPENAI_API_KEY` and `OPENROUTER_API_KEY`; see [`python/README.md`](python/README.md) for running `python -m ttng_story`):

如需配置 Python 引擎（`python/.env-template` 包含 `OPENAI_API_KEY` 与 `OPENROUTER_API_KEY`，运行 `python -m ttng_story` 详见 [`python/README.md`](python/README.md)）：

```bash
cd python
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env-template .env
```

## Architecture & Structure / 技术栈与目录结构

**Tech Stack / 技术栈**: React 19, TypeScript, Vite 6, Cytoscape.js, `@dnd-kit` (`apps/web`); Python 3, `langchain-core`, `openai`, `pytest` (`python`); JSON Schema (`schema`).

| Path / 路径 | Description / 说明 |
| --- | --- |
| [`apps/web/`](apps/web/) | Time-by-track graph editor with DAG/force views, undo/redo, and OpenRouter AI generation<br>时间–轨道图编辑器，支持 DAG/力导向视图、撤销/重做与 OpenRouter AI 生成 |
| [`python/`](python/) | Alignment and LLM chapter generation engine (`ttng_story.py`, `storytale.py`)<br>叙事对齐与大模型分章生成引擎（`ttng_story.py`、`storytale.py`） |
| [`schema/`](schema/) | Shared JSON Schemas (`graph`, `graph-file`, `story`) and cross-suite fixtures<br>共享的 JSON Schema（`graph`、`graph-file`、`story`）与跨测试套件固件 |
| [`examples/`](examples/) | Sample narrative graph (`little-red-riding-hood.json`) loadable in the editor<br>示例叙事图（`little-red-riding-hood.json`），可在编辑器中加载 |
| [`docs/`](docs/) | Migration, refactor, and thesis mapping notes (`THESIS.md`, `REFACTOR.md`, `MIGRATION.md`)<br>迁移、重构与论文对照文档（`THESIS.md`、`REFACTOR.md`、`MIGRATION.md`） |
| [`legacy/`](legacy/) | Earlier `gpt_storyteller` pipeline retained temporarily during migration into `python/`<br>早期 `gpt_storyteller` 流水线，迁入 `python/` 期间临时保留 |

## Development & Testing / 开发与测试

| Command / 命令 | Scope / 目录 | Purpose / 用途 |
| --- | --- | --- |
| `npm run dev` | `apps/web` | Start Vite dev server on `http://localhost:3000`<br>在 `http://localhost:3000` 启动 Vite 开发服务器 |
| `npm run typecheck` | `apps/web` | Type-check TypeScript (`tsc --noEmit`)<br>运行 TypeScript 类型检查（`tsc --noEmit`） |
| `npm test` | `apps/web` | Run Vitest unit and schema tests (`vitest run`)<br>运行 Vitest 单元与 Schema 测试（`vitest run`） |
| `npm run build` | `apps/web` | Build production bundle (`vite build`)<br>生成生产构建（`vite build`） |
| `python -m pytest` | `python` | Run Python engine tests (install `requirements-dev.txt` first)<br>运行 Python 引擎测试（需先安装 `requirements-dev.txt`） |

## Contributing / 参与贡献

1. Fork this repository and create a feature branch from `main`.<br>Fork 本仓库，并从 `main` 分支切出新分支。
2. Run `npm run typecheck`, `npm test`, and `npm run build` in `apps/web/`, plus `python -m pytest` in `python/` when touching Python or schema files.<br>在 `apps/web/` 运行 `npm run typecheck`、`npm test`、`npm run build`；如涉及 Python 或 Schema 改动，同时在 `python/` 运行 `python -m pytest`。
3. Open a pull request describing the change and verification results.<br>提交 Pull Request，说明改动内容与本地校验结果。

## License / 许可证

[MIT](LICENSE). Previously named `gpt_storytale` (old URLs redirect here).

采用 [MIT](LICENSE) 许可证。本仓库曾用名为 `gpt_storytale`（旧地址会自动重定向至此）。

---

<!-- series-footer:start -->

<p align="center">
<a href="https://github.com/SonghaiFan/narrative-graph"><picture data-monochrome="ttng"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/ttng-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/ttng.png" width="32" height="32" alt="ttng" title="ttng" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/cytocausal"><picture data-monochrome="cytocausal"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/cytocausal-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/cytocausal.png" width="32" height="32" alt="cytocausal" title="cytocausal" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/aethel"><picture data-monochrome="aethel"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/aethel-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/aethel.png" width="32" height="32" alt="Aethel" title="Aethel" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/visdelta"><picture data-monochrome="visdelta"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/visdelta-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/visdelta.png" width="32" height="32" alt="VisDelta" title="VisDelta" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/syuze"><picture data-monochrome="syuze"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/syuze-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/syuze.png" width="32" height="32" alt="syuze" title="syuze" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/news-metro"><picture data-monochrome="news-metro"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/news-metro-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/news-metro.png" width="32" height="32" alt="News Metro" title="News Metro" /></picture></a>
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
