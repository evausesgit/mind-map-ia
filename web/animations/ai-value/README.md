# AI Value — Rethinking the Entire IT Ecosystem

Interactive animation for Equity IT senior management and IT Leads (Cash Equity, Prime, DEC, Asset Servicing): AI value beyond coding speed, how to measure it, and how to track the 2027 transformation.

- Page: `web/animations/ai-value.html` (EN/FR)
- Storyboard + presenter narration: [`STORYBOARD.md`](STORYBOARD.md)
- English voice-over: `narration-en.mp3`, from `data/narration/ai-value-en.yaml`

## Files

| File | Role |
|---|---|
| `../ai-value.html` | Player: controls, presenter mode, notes, team selector, tooltips, export |
| `config.js` | **Everything editable**: colours, activities, AI coverage statuses, delivery breakdowns, KPI definitions, team data, trajectories, timings, EN/FR copy, narration |
| `engine.js` | Builds the 1920×1080 SVG stage and one GSAP timeline from the config. No copy, no data |
| `narration-en.mp3` | English voice-over (Kokoro), played in sync with the timeline. Generated, do not edit |
| `../mcp-explainer/gsap.min.js` | GSAP, vendored (shared with the other explainers) |

No build step, no framework, no network calls at runtime except optional Google Fonts (the page falls back to system fonts after 2.5 s, so it works offline).

## Running it

Open `web/animations/ai-value.html` from any static web server (or directly from disk).

URL parameters:

| Parameter | Effect |
|---|---|
| `?lang=fr` | French (default: browser language, then `localStorage`) |
| `?scene=twoDims` or `?scene=7` | Start on a scene (ids: `ecosystem`, `ai`, `lifecycle`, `investigation`, `governance`, `infra`, `twoDims`, `levels`, `maturity`, `matrix`, `journey`, `together`, `vision`) |
| `?t=120` | Start at 120 s |
| `?presenter=1` | Presenter mode on (pause at the end of each scene) |
| `?speed=1.5` | Playback speed (0.5 / 0.75 / 1 / 1.25 / 1.5 / 2) |
| `?autoplay=0` | Don't start playing |
| `?chrome=0` | Hide all controls (for screen capture) |
| `?record=1` | Frame-exact mode used by the MP4 renderer |

### Controls

| Key | Action |
|---|---|
| Space / K | Play / pause |
| → / PageDown | Next scene (in presenter mode: continue) |
| ← / PageUp | Previous scene (or restart current) |
| 1–9, 0 | Jump to scene 1–10 |
| S | Scene menu |
| P | Presenter mode: pauses ~1 s before each scene ends |
| N | Presenter notes (narration of the current scene) |
| + / − | Playback speed |
| E | Export the current frame as SVG (editable vector) or PNG |
| V | Voice-over on / off (English only) |
| F | Full screen |
| R | Replay from the start |

The timeline is scrubbable (drag the bar; hover shows the scene). Scenes 10–11 show a **team selector** (top right) to show or hide each team. Hovering an activity, metric or team marker shows a **tooltip**.

### Voice-over

In English the animation plays with a voice-over (button with the speaker icon, or V). The timeline is the clock: the audio follows it when you scrub, jump to a scene, change speed or pause, and stops at each presenter-mode pause. Browsers block sound until the first click, so the page then shows a **Turn on voice** button. The choice is remembered (`mmia-voice`). French has no voice-over yet; the button is hidden.

The spoken lines (`data/narration/ai-value-en.yaml`) are a tighter version of the presenter notes. Each scene's closing caption is held long enough for its lines (`holds` in `config.js`). If you change timings or holds, move the cue times in the YAML and regenerate from the repo root (needs ffmpeg; fails if two lines overlap):

```bash
uv run --python 3.12 --with kokoro --with soundfile --with 'misaki[en]' --with pip --with pyyaml \
  python scripts/generate_narration.py data/narration/ai-value-en.yaml
```

## Editing the content (`config.js`)

### Data status: illustrative, actual, target

Every figure shipped is **synthetic and illustrative**. Screens carrying numbers show an `ILLUSTRATIVE` tag; the ecosystem statuses and the maturity framework show `TEMPLATE · TO BE COMPLETED WITH IT LEADS`. When a team supplies real data, set `type: "actual"` (or `"target"` for objectives) on the figure:

- Trajectories (scene 11): each point has `type`; segments are drawn **dashed** (illustrative), **solid** (actual) or **dotted** (target).
- Team positions (scene 10): `teams[].type`, shown in the tooltip.

### AI coverage statuses (scenes 1–2)

`pillars[].activities[].status`: `operational`, `emerging`, `opportunity`, `restricted`, `notAssessed`. They appear as small badges on each activity (shape + colour, never replacing the pillar colour). Only two values come from the brief: Build & Test = `operational` (coding assistants in use) and Production incidents = `restricted` (production agent usage not enabled). Everything else is `notAssessed` until assessed **with** each IT Lead. `aiWaves` sets the order in which AI connects to activities.

### Delivery timelines (scenes 3 and 7)

`timelines.today | codingOnly | aiEnabled`: each phase is a list of `[kind, days]` chunks, `kind` ∈ `human | auto | machine | wait`. The engine **computes** every number on screen from these: phase widths, elapsed totals (18 / 15 / 11), human effort in person-days (10.5 / 7.5 / 4), the coding-only gain (−60% coding time → −17% delivery time) and the "7 days saved" area. Change the chunks and the screens follow.

Scene 7's rules are built in: both timelines use the same absolute scale and the same total width, the dashed area keeps the original footprint, and the AI-enabled Production marker sits at the AI total (day 11), not at the end of the dashed area.

### Other data

- `governance`: effort vs organisational waiting (days) for today / AI-assisted / with process redesign.
- `infra`: arrival rate, test capacity and capacity after each lever. Scene 6 runs a deterministic FIFO queue simulation from these, so the queue is exact at any scrub position.
- `reach`: pictograms per sector per radial layer (today / expanded / final vision). The IT team circle never changes size.
- `maturity` + `metricValues`: the 7 dimensions, their indicator kind (`leading | operational | business | guardrail`) and metrics. Values are empty ("—", to be measured) until you fill `metricValues`, e.g. `metricValues: { leadTime: { value: "−12%" } }`. **No composite score is computed.**
- `matrix`: axis ranges and configurable quadrant thresholds (`xThreshold`, `yThreshold`).
- `teams`, `trajectories`: per-team productivity / lead-time improvement and quarterly points. DEC and Asset Servicing trajectories are placeholders to replace.
- `holds`: seconds each scene stays on screen after its build; `speed`: global tempo.

### Measurement rules (keep these when you populate data)

- **Productivity** = comparable, quality-adjusted output per unit of human effort, against the team's own baseline.
- **Delivery lead time** = elapsed working days from an agreed business-demand start point to production deployment.
- Do not aggregate heterogeneous output categories without an agreed normalisation method.
- Do not attribute all measured improvement to AI automatically.
- The matrix is not a ranking: equal markers, each team vs its own baseline and comparable workload.

### Copy and translation

All on-screen text is in `strings.en` / `strings.fr`. French falls back to English key by key when a string is missing. `{a}`, `{b}`, `{n}` placeholders are filled with computed numbers.

## Static exports

- **Per frame**: press E → SVG (vector, editable in Illustrator/Figma/PowerPoint; fonts are referenced by name, so install Inter for an exact match) or PNG 1920×1080.
- **Video**: `uv run --with playwright python scripts/render_mcp_explainer.py --page web/animations/ai-value.html --audio web/animations/ai-value/narration-en.mp3` renders `web/animations/ai-value.mp4` frame by frame with the voice-over (needs ffmpeg). The export menu (E) offers it for download, so re-render it after any change to the animation or its narration.

## Deploying inside a corporate network

Copy these files, keeping the relative paths:

```
animations/ai-value.html
animations/ai-value/config.js
animations/ai-value/engine.js
animations/ai-value/narration-en.mp3   (optional: voice-over)
animations/mcp-explainer/gsap.min.js
favicon.svg                      (optional)
```

Any static host works (IIS, nginx, SharePoint document library, a file share opened in a browser). To remove the Google Fonts call entirely, delete the three `<link>` lines for fonts.googleapis.com in `ai-value.html`; the system font stack is used instead. The page embeds no credentials and no production data; keep it that way and load approved figures only through `config.js`.

## Validation performed

Rendered headless (Chromium, 1920×1080) in EN and FR, all 13 scenes. Checks: no console errors; computed totals (18 / 15 / 11 days, 10.5 / 7.5 / 4 person-days, −60% / −17%, 7 days saved); matrix markers at their configured coordinates; frames identical whether reached directly or after scrubbing back and forth; scene menu, presenter auto-pause, speed, notes, team selector, tooltips and SVG export exercised. Voice-over: audio stays within 0.1 s of the timeline after scene jumps and at 1.25× speed, pauses with the animation, toggles with V, hidden in French.
