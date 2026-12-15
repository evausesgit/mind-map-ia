# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project is

A static site generator that produces interactive, bilingual (EN/FR) mind maps and educational pages about the LLM/AI ecosystem. Python scripts read YAML/Markdown data files and output standalone HTML pages. Deployed to GitHub Pages.

## Commands

```bash
# Regenerate all pages (run from repo root)
python scripts/generate_home.py                                              # index.html (landing page) + news.html
python scripts/generate.py data/ecosystem-macro.yaml web/macro.html         # "Big Picture" map
python scripts/generate.py data/ecosystem.yaml web/ecosystem.html           # "Full Ecosystem" map
python scripts/generate.py data/rag-pattern.yaml web/rag-pattern.html       # RAG pattern map
python scripts/generate.py data/cloud-managed.yaml web/cloud-managed.html   # Cloud Managed AI map
python scripts/generate.py data/ai-agents.yaml web/ai-agents.html           # AI Agents map
python scripts/generate.py data/ai-coding-assistants.yaml web/ai-coding-assistants.html
python scripts/generate.py data/open-weights-models.yaml web/open-weights-models.html
python scripts/generate.py data/proprietary-models.yaml web/proprietary-models.html
python scripts/generate_mermaid.py data/dense-vs-moe.yaml web/dense-vs-moe.html  # Mermaid diagram
python scripts/generate_glossary.py                                          # web/glossary.html
python scripts/generate_topic.py                                             # web/topics/*.html
python scripts/generate.py data/use-cases.yaml web/use-cases.html
python scripts/generate_quantization_visual.py                               # web/quantization.html
python scripts/generate_llm_chatbot.py                                       # web/animations/llm-chatbot.html
python scripts/generate_concept_slide.py                                     # data/slides/*.yaml → concept slides in web/animations/
```

Only dependency: `pyyaml` (`pip install pyyaml`).

Voice-over of the MCP animation (`data/narration/*.yaml` → `web/animations/mcp-explainer/narration-en.mp3`), regenerated locally with Kokoro, not in CI. The cue times follow the animation, so update them if `config.js` timings change:

```bash
uv run --python 3.12 --with kokoro --with soundfile --with 'misaki[en]' --with pip --with pyyaml python scripts/generate_narration.py
```

The MCP animation's French track (`data/narration/mcp-agentic-architecture-fr.yaml`, voice Apolline) uses Gradium's hosted TTS instead (`engine: gradium`), for a native French voice. It needs `GRADIUM_API_KEY` in the environment and spends about one credit per character; unchanged lines are reused from `~/.cache/mmia-narration`:

```bash
uv run --python 3.12 --with numpy --with soundfile --with pyyaml python scripts/generate_narration.py data/narration/mcp-agentic-architecture-fr.yaml
```

Its on-screen French text is the `MCP_EXPLAINER_CONFIG_FR` overlay at the end of `web/animations/mcp-explainer/config.js`; the page picks it with `?lang=fr` or a French browser.

The Trusted Data animation has one track per language, cue times following `web/animations/trusted-data/engine.js`: `data/narration/trusted-data-en.yaml` (Kokoro, first command) and `data/narration/trusted-data-fr.yaml` (Gradium, voice Apolline, second command).

The AI Value animation has an English track only: `data/narration/ai-value-en.yaml` (Kokoro, first command with that path) → `web/animations/ai-value/narration-en.mp3`. Its cue times follow `web/animations/ai-value/engine.js` and the `holds` in its `config.js`, which are sized so each scene fits its lines.

**Note:** The CI pipeline only regenerates `macro.html`, `ecosystem.html`, `dense-vs-moe.html`, `glossary.html`, `index.html` and `news.html`. All other pages (topic maps, slides, topic articles) must be regenerated locally and committed. Any change to `scripts/site_chrome.py` (nav, tokens, header) affects every page, so regenerate them all.

## Architecture

```
data/
  *.yaml          → scripts/generate.py        → web/*.html       (Cytoscape.js maps)
  dense-vs-moe.yaml → scripts/generate_mermaid.py → web/dense-vs-moe.html
  glossary.yaml   → scripts/generate_glossary.py → web/glossary.html
  topics/*.md     → scripts/generate_topic.py  → web/topics/*.html
  maps.yaml       → scripts/generate_home.py   → web/index.html
  news.yaml       → scripts/generate_home.py   → web/news.html
```

Every generator builds its page chrome from **`scripts/site_chrome.py`**: design tokens (light by default, dark via the header toggle), Google Fonts (Geist / Geist Mono / Newsreader), the sticky header with the 4-entry nav (Maps ▾ · Articles ▾ · News · Glossary), the global search widget, EN/FR toggle and footer. It also remembers the reader's language and theme in `localStorage` (`mmia-lang`, `mmia-theme`). Pages style their own content with the same CSS variables (`--bg`, `--surface`, `--ink`, `--muted`, `--line`, `--accent`…) — never hard-coded colours.

All generated HTML files are committed to the repo and served directly via GitHub Pages.

## Data layer (`data/`)

- **`maps.yaml`** — registry of all maps (id, title EN/FR, description EN/FR, output path, data source path, optional `kind: diagram`), plus `animations:`, `slides:` and external `links:`. Read by `site_chrome.py` to build the nav and by the home page. Every page in `web/animations/` must have an entry here under `animations:` or `slides:`, so it appears in the Maps menu; adding one means regenerating all pages.
- **`ecosystem.yaml`** — full ecosystem map (~53 nodes)
- **`ecosystem-macro.yaml`** — simplified "big picture" map (~26 nodes)
- **`rag-pattern.yaml`**, **`cloud-managed.yaml`**, **`ai-agents.yaml`**, **`ai-coding-assistants.yaml`**, **`open-weights-models.yaml`**, **`proprietary-models.yaml`** — thematic Cytoscape maps
- **`dense-vs-moe.yaml`** — Mermaid diagram (different format: describes flowchart steps, not graph nodes)
- **`glossary.yaml`** — glossary terms (id, label EN/FR, definition EN/FR, aliases, related terms)
- **`topics/*.md`** — educational articles with YAML frontmatter + bilingual Markdown content (separated by `<!-- LANG:EN -->` / `<!-- LANG:FR -->` markers)
- **`layouts/`** — JSON layout overrides (e.g. `ecosystem-macro-layout.json`) for persisting manual node positions
- **`sources/`** — raw source material (articles, notes) used to populate data, named `YYYY-MM-DD-slug.md`. Never modified by generators.

### Node schema (Cytoscape maps)

Each node has: `id`, `layer` (1–5), `category`, `label` (EN/FR), `description` (EN/FR), `status` (`stable` | `evolving` | `emerging` | `deprecated`), and optionally `link`.

## Scripts

### `scripts/generate.py` (~2100 lines)

Generates Cytoscape.js mind map pages. Key responsibilities:
- Parses YAML and builds Cytoscape.js `elements` (nodes + edges)
- Computes a **5-layer horizontal layout** (Layer 1 = Foundations on the right, Layer 5 = Dev Tools on the left). Layer 2 is split into two columns: providers (right) and models (left). Layout constants at top of file (`LAYER_X`, `NODE_SPACING_Y`, etc.)
- Generates self-contained HTML with all JS/CSS inlined (Cytoscape.js loaded from `web/cytoscape.min.js`)
- Features: bilingual toggle (EN/FR), full-text search, layer background panels, status legend, `localStorage`-based drag-and-drop persistence
- Also generates `*-slides.html` variants (presentation mode)

### `scripts/generate_mermaid.py` (~238 lines)

Generates a standalone HTML page embedding a Mermaid.js diagram from a YAML spec. Used for `dense-vs-moe.html`.

### `scripts/generate_glossary.py` (~543 lines)

Generates `web/glossary.html` from `data/glossary.yaml`. Features: alphabetical index, search, bilingual toggle, cross-links between terms.

### `scripts/generate_topic.py` (~633 lines)

Generates `web/topics/*.html` from `data/topics/*.md`. Each topic file has YAML frontmatter (id, title EN/FR, summary, tags, related_terms, related_nodes, status, date) and bilingual Markdown content.

### `scripts/generate_home.py`

Generates `web/index.html` (hero, sticky news rail with the latest 30 items, maps & diagrams, articles, animations, resources) and `web/news.html` (full feed grouped by month, type filters, text filter, one `#news-<date>-<slug>` anchor per item). Old `index.html#news-…` links redirect to `news.html`.

### `scripts/site_chrome.py`

Shared header, nav, footer, tokens and theme/language memory used by every generator (see Architecture).

## Frontend (`web/`)

- `cytoscape.min.js` — vendored Cytoscape.js asset
- `mermaid.min.js` — vendored Mermaid.js asset
- `topics/` — generated topic article pages
- All other `.html` files are generated (do not edit by hand)

## Content workflow

See `KNOWLEDGE.md` for the full content ingestion workflow (how to add new terms, nodes, or topic articles from a source).
