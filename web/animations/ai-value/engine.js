/*
 * AI Value — Rethinking the Entire IT Ecosystem · animation engine
 * ----------------------------------------------------------------
 * AIValue.mount(container, config, lang) builds a 1920×1080 SVG stage and a
 * single paused GSAP timeline from config.js. Nothing here is copy or data:
 * every label, number, colour and status comes from the config.
 *
 * Scrub-safe rules (same as the other explainers on this site):
 *  - Every element is created at build time; the timeline only animates.
 *  - Persistent state changes go through `to()` (explicit fromTo).
 *  - Computed visuals (bars, rings, queues) go through `fx()`, a pure
 *    function of progress, so any seek renders the exact frame.
 *
 * Reusable diagram components (each a function below):
 *   ecosystem()      four-pillar IT ecosystem + hub + AI enablement layer
 *   statusBadge()    AI coverage indicator (shape + colour)
 *   ganttRow()       segmented delivery timeline (by kind or by phase)
 *   radial()         radial business-reach perimeter around a fixed team
 *   simulateQueue()  deterministic pipeline queue (infra bottleneck)
 *   matrixPlot()     cross-team performance matrix + trajectories
 *
 * Returns { timeline, duration, scenes:[{id,label,time,end}], svg, seek,
 *           setTeams(ids), teamIds, strings }.
 */
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const W = 1920, H = 1080;

  function mk(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, v) => a + (b - a) * v;
  const sum = (a) => a.reduce((s, x) => s + x, 0);

  function isObj(o) { return o && typeof o === "object" && !Array.isArray(o); }
  function merge(base, over) {
    if (!isObj(base) || !isObj(over)) return over === undefined ? base : over;
    const out = { ...base };
    for (const k in over) out[k] = k in base ? merge(base[k], over[k]) : over[k];
    return out;
  }
  const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));

  function mount(container, cfg, lang) {
    const th = cfg.theme;
    const L = lang === "en" ? cfg.strings.en : merge(cfg.strings.en, cfg.strings[lang] || {});
    const TIPS = (cfg.tips && (cfg.tips[lang] || cfg.tips.en)) || {};
    const k = 1 / (cfg.speed || 1);
    const S = (v) => v * k;
    const HOLD = (id) => S((cfg.holds && cfg.holds[id]) || 4);
    const PC = th.pillars;
    const num = (n) => Number(n).toLocaleString(lang === "fr" ? "fr-FR" : "en-US", { maximumFractionDigits: 1 });

    // ── SVG scaffold ────────────────────────────────────────────────────────
    const svg = mk("svg", {
      xmlns: NS, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet",
      class: "av-stage", role: "img", "aria-label": L.title,
    });
    container.appendChild(svg);
    svg.style.fontFamily = th.font;
    const defs = mk("defs", {}, svg);
    const shadow = mk("filter", { id: "av-shadow", x: "-10%", y: "-10%", width: "120%", height: "130%" }, defs);
    mk("feDropShadow", { dx: 0, dy: 3, stdDeviation: 8, "flood-color": "#0B2A20", "flood-opacity": 0.08 }, shadow);
    const hatch = mk("pattern", { id: "av-hatch", width: 9, height: 9, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    mk("rect", { width: 9, height: 9, fill: "#E7ECE9" }, hatch);
    mk("line", { x1: 0, y1: 0, x2: 0, y2: 9, stroke: th.waiting, "stroke-width": 3.4 }, hatch);
    const dots = mk("pattern", { id: "av-dots", width: 32, height: 32, patternUnits: "userSpaceOnUse" }, defs);
    mk("circle", { cx: 16, cy: 16, r: 1, fill: th.heading, "fill-opacity": 0.07 }, dots);

    mk("rect", { x: 0, y: 0, width: W, height: H, fill: th.bg }, svg);
    mk("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#av-dots)" }, svg);
    const worlds = mk("g", {}, svg);
    const screenG = mk("g", {}, svg);
    const measureG = mk("g", { visibility: "hidden" }, svg);

    // ── Text helpers ────────────────────────────────────────────────────────
    function txt(parent, s, x, y, o = {}) {
      const t = mk("text", {
        x, y,
        "font-family": o.mono ? th.mono : th.font,
        "font-size": o.size || 16,
        "font-weight": o.weight || 500,
        fill: o.fill || th.ink,
        "text-anchor": o.anchor || "middle",
        "letter-spacing": o.ls || null,
        "dominant-baseline": "central",
        opacity: o.opacity,
        "font-style": o.italic ? "italic" : null,
      }, parent);
      t.textContent = s;
      return t;
    }
    const mcache = new Map();
    function measure(s, o = {}) {
      const key = `${s}|${o.size}|${o.weight}|${o.mono}|${o.ls}`;
      if (mcache.has(key)) return mcache.get(key);
      const t = txt(measureG, s, 0, 0, o);
      const w = t.getComputedTextLength();
      measureG.removeChild(t);
      mcache.set(key, w);
      return w;
    }
    function wrap(s, maxW, o) {
      const lines = [];
      let line = "";
      for (const w of String(s).split(" ")) {
        const tryLine = line ? line + " " + w : w;
        if (line && measure(tryLine, o) > maxW) { lines.push(line); line = w; }
        else line = tryLine;
      }
      if (line) lines.push(line);
      return lines;
    }
    function para(parent, s, x, y, maxW, o = {}) {
      const lines = wrap(s, maxW, o);
      const lh = o.lh || (o.size || 16) * 1.3;
      const y0 = o.vcenter ? y - ((lines.length - 1) * lh) / 2 : y;
      return lines.map((l, i) => txt(parent, l, x, y0 + i * lh, o));
    }

    // ── Timeline + state helpers ────────────────────────────────────────────
    const tl = gsap.timeline({ paused: true });
    const state = new Map();
    const DEF = { opacity: 1, x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1, rotation: 0 };
    function init(el, props) {
      gsap.set(el, props);
      const s = state.get(el) || {};
      for (const key in props) if (typeof props[key] === "number") s[key] = props[key];
      state.set(el, s);
    }
    function to(el, props, at, dur = 0.6, ease = "power2.inOut") {
      const s = state.get(el) || {};
      const from = {};
      for (const key in props) from[key] = key in s ? s[key] : DEF[key];
      tl.fromTo(el, from, { ...props, duration: Math.max(dur, 0.001), ease, immediateRender: false }, at);
      state.set(el, { ...s, ...props });
    }
    const show = (el, at, dur = 0.6, ease = "power3.out") => to(el, { opacity: 1, x: 0, y: 0, scale: 1 }, at, S(dur), ease);
    const hide = (el, at, dur = 0.5) => to(el, { opacity: 0 }, at, S(dur), "power2.in");
    const fade = (el, a, at, dur = 0.5) => to(el, { opacity: a }, at, S(dur));
    const hidden = (el, extra = {}) => init(el, { opacity: 0, transformOrigin: "50% 50%", ...extra });
    function fx(at, dur, render, ease = "none") {
      const p = { v: 0 };
      render(0);
      tl.fromTo(p, { v: 0 }, {
        v: 1, duration: Math.max(dur, 0.001), ease, immediateRender: false,
        onUpdate: () => render(p.v),
      }, at);
    }
    function win(at, fadeIn, hold, fadeOut, apply) {
      const total = fadeIn + hold + fadeOut;
      fx(at, total, (v) => {
        if (v <= 0 || v >= 1) return apply(0, v);
        const t = v * total;
        const a = t < fadeIn ? t / fadeIn : t > fadeIn + hold ? (total - t) / fadeOut : 1;
        apply(easeOut(clamp01(a)), v);
      });
    }
    function drawIn(path, at, dur, ease = "power2.inOut") {
      const len = path.getTotalLength();
      path.setAttribute("stroke-dasharray", `${len} ${len + 2}`);
      path.setAttribute("stroke-dashoffset", len);
      tl.fromTo(path, { attr: { "stroke-dashoffset": len } }, {
        attr: { "stroke-dashoffset": 0 }, duration: Math.max(dur, 0.001), ease, immediateRender: false,
      }, at);
    }
    // Count a number up/down inside a text element
    function counter(el, from, to_, at, dur, format = (v) => num(Math.round(v * 2) / 2)) {
      fx(at, dur, (v) => { el.textContent = format(lerp(from, to_, easeInOut(v))); });
    }

    // ── Visual primitives ───────────────────────────────────────────────────
    function glyph(parent, type, x, y, color, sc = 1, o = {}) {
      const g = mk("g", { transform: `translate(${x} ${y}) scale(${sc})`, fill: "none", stroke: color, "stroke-width": o.sw || 1.7, "stroke-linejoin": "round", "stroke-linecap": "round" }, parent);
      const P = (d, extra) => mk("path", { d, ...extra }, g);
      switch (type) {
        case "user": mk("circle", { cx: 0, cy: -5, r: 5.2 }, g); P("M-9.5,10 C-9.5,1.5 9.5,1.5 9.5,10"); break;
        case "users": mk("circle", { cx: -5, cy: -4, r: 4 }, g); mk("circle", { cx: 6, cy: -5, r: 4 }, g); P("M-12,9 C-12,2 2,2 2,9 M0,8 C0,1 14,1 14,8"); break;
        case "spark": P("M0,-11 C1.2,-3 3,-1.2 11,0 C3,1.2 1.2,3 0,11 C-1.2,3 -3,1.2 -11,0 C-3,-1.2 -1.2,-3 0,-11 Z", { fill: color, stroke: "none" }); break;
        case "lock": mk("rect", { x: -7, y: -1, width: 14, height: 10, rx: 2 }, g); P("M-4.5,-1 V-4.5 C-4.5,-10 4.5,-10 4.5,-4.5 V-1"); break;
        case "doc": mk("rect", { x: -7, y: -9, width: 14, height: 18, rx: 2 }, g); P("M-3.5,-4 H3.5 M-3.5,0 H3.5 M-3.5,4 H1"); break;
        case "check": mk("circle", { r: 9.5 }, g); P("M-4.5,0 L-1.5,3.5 L5,-3.5"); break;
        case "tick": P("M-5,0 L-1.5,4 L6,-4.5"); break;
        case "chart": mk("rect", { x: -9, y: -9, width: 18, height: 18, rx: 2.5 }, g); P("M-6,4 L-2,-1 L1.5,2 L6,-5"); break;
        case "list": mk("rect", { x: -8, y: -9, width: 16, height: 18, rx: 2 }, g); P("M-4.5,-4 L-3,-2.5 L-0.5,-5 M1.5,-3.5 H5 M-4.5,2 L-3,3.5 L-0.5,1 M1.5,2.5 H5"); break;
        case "plus": mk("circle", { r: 9 }, g); P("M0,-4.5 V4.5 M-4.5,0 H4.5"); break;
        case "clock": mk("circle", { r: 9 }, g); P("M0,-5 V0 L3.5,2.5"); break;
        case "server": mk("rect", { x: -9, y: -9, width: 18, height: 7.5, rx: 1.5 }, g); mk("rect", { x: -9, y: 1.5, width: 18, height: 7.5, rx: 1.5 }, g); P("M-5,-5.2 H-4 M-5,5.3 H-4"); break;
        case "db": mk("ellipse", { cx: 0, cy: -6, rx: 8, ry: 3 }, g); P("M-8,-6 V6 C-8,10 8,10 8,6 V-6 M-8,0 C-8,4 8,4 8,0"); break;
        case "code": P("M-4,-6 L-10,0 L-4,6 M4,-6 L10,0 L4,6 M1.5,-8 L-1.5,8"); break;
        case "search": mk("circle", { cx: -2, cy: -2, r: 6.5 }, g); P("M3,3 L9,9"); break;
        case "pulse": P("M-11,0 H-5 L-2,-7 L2,7 L5,0 H11"); break;
        case "shield": P("M0,-10 L8,-6.5 V0 C8,6 4,9 0,11 C-4,9 -8,6 -8,0 V-6.5 Z"); P("M-3.5,0.5 L-1,3 L4,-2.5"); break;
        case "plug": mk("rect", { x: -7, y: -3, width: 14, height: 10, rx: 3 }, g); P("M-3,-3 V-9 M3,-3 V-9 M0,7 V11"); break;
        case "gear": mk("circle", { r: 3.5 }, g); P("M0,-10 V-6 M0,6 V10 M-10,0 H-6 M6,0 H10 M-7,-7 L-4.2,-4.2 M4.2,4.2 L7,7 M7,-7 L4.2,-4.2 M-4.2,4.2 L-7,7"); break;
        case "bolt": P("M2,-11 L-6,1 H0 L-2,11 L6,-1 H0 Z"); break;
        case "flag": P("M-6,10 V-10 M-6,-9 H7 L4,-4.5 L7,0 H-6"); break;
        case "loop": P("M-8,-2 A8,8 0 1 1 -2,7 M-8,-2 L-9,-8 M-8,-2 L-2,-3"); break;
        case "stack": [-6, 0, 6].forEach((dy) => mk("rect", { x: -9, y: dy - 2, width: 18, height: 4, rx: 2 }, g)); break;
        case "alert": P("M0,-10 L10,8 H-10 Z"); P("M0,-3 V2 M0,5 V5.5"); break;
        case "hourglass": P("M-7,-10 H7 M-7,10 H7 M-6,-10 C-6,-3 6,-3 6,0 C6,3 -6,3 -6,10 M6,-10 C6,-3 -6,-3 -6,0 C-6,3 6,3 6,10"); break;
        default: mk("circle", { r: 4, fill: color, stroke: "none" }, g);
      }
      return g;
    }

    // White card: outer (static position) > g (animated) > base + content
    function box(parent, o) {
      const { x, y, w, h } = o;
      const r = o.r != null ? o.r : 16;
      const outer = mk("g", { transform: `translate(${x} ${y})` }, parent);
      const g = mk("g", {}, outer);
      const base = mk("rect", {
        x: -w / 2, y: -h / 2, width: w, height: h, rx: r,
        fill: o.fill || "#fff", stroke: o.stroke || th.line, "stroke-width": o.sw || 1.2,
        filter: o.flat ? null : "url(#av-shadow)", "stroke-dasharray": o.dash || null,
      }, g);
      const content = mk("g", {}, g);
      return { outer, g, base, content, x, y, w, h, r };
    }

    // Rounded label chip. o: size, h, fill, stroke, textFill, glyph, weight, anchor
    function chip(parent, s, x, y, o = {}) {
      const size = o.size || 15, h = o.h || 36, pad = o.pad || 15;
      const font = { size, weight: o.weight || 500, mono: o.mono, ls: o.ls };
      const tw = measure(s, font);
      const gw = o.glyph ? 24 : 0;
      const w = o.w || tw + pad * 2 + gw;
      const cx = o.anchor === "start" ? x + w / 2 : o.anchor === "end" ? x - w / 2 : x;
      const outer = mk("g", { transform: `translate(${cx} ${y})` }, parent);
      const g = mk("g", {}, outer);
      const rect = mk("rect", {
        x: -w / 2, y: -h / 2, width: w, height: h, rx: o.r != null ? o.r : 10,
        fill: o.fill || "#fff", stroke: o.stroke || th.line, "stroke-width": o.sw || 1.2, "stroke-dasharray": o.dash || null,
      }, g);
      const tx = -w / 2 + pad + gw + (o.w ? (w - pad * 2 - gw - tw) / 2 : 0);
      if (o.glyph) glyph(g, o.glyph, -w / 2 + pad + 8, 0, o.glyphColor || o.textFill || th.ink, o.glyphScale || 0.8);
      const t = txt(g, s, tx, 0.5, { ...font, fill: o.textFill || th.ink, anchor: "start" });
      return { outer, g, rect, t, w, h, x: cx, y, L: { x: cx - w / 2, y }, R: { x: cx + w / 2, y } };
    }

    // Flow layout: returns positions for chips of given widths
    function flow(widths, x0, y0, maxW, rowH, gap = 12) {
      const pos = [];
      let x = x0, y = y0;
      widths.forEach((w) => {
        if (x > x0 && x + w > x0 + maxW) { x = x0; y += rowH; }
        pos.push({ x: x + w / 2, y });
        x += w + gap;
      });
      return pos;
    }

    // AI coverage indicator: shape + colour, never replaces pillar colour
    function statusBadge(parent, status, x, y, r = 8) {
      const g = mk("g", { transform: `translate(${x} ${y})` }, parent);
      const c = th.status[status] || th.faint;
      if (status === "operational") {
        mk("circle", { r, fill: c, stroke: "#fff", "stroke-width": 2 }, g);
        mk("path", { d: `M${-r * 0.45},0 L${-r * 0.1},${r * 0.38} L${r * 0.5},${-r * 0.35}`, fill: "none", stroke: "#fff", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      } else if (status === "emerging") {
        mk("circle", { r, fill: "#fff", stroke: c, "stroke-width": 2 }, g);
        mk("path", { d: `M0,${-r} A${r},${r} 0 0 1 0,${r} Z`, fill: c }, g);
      } else if (status === "opportunity") {
        mk("circle", { r, fill: "#fff", stroke: c, "stroke-width": 2 }, g);
        mk("circle", { r: r * 0.32, fill: c }, g);
      } else if (status === "restricted") {
        mk("circle", { r, fill: c, stroke: "#fff", "stroke-width": 2 }, g);
        mk("path", { d: `M${-r * 0.5},0 H${r * 0.5}`, stroke: "#fff", "stroke-width": 2.2, "stroke-linecap": "round" }, g);
      } else {
        mk("circle", { r, fill: "#fff", stroke: c, "stroke-width": 1.8, "stroke-dasharray": "2.6 2.4" }, g);
      }
      return g;
    }

    // A moving dot along a path (light-theme comet)
    function dot(parent, d, color, at, dur, o = {}) {
      const p = mk("path", { d }, measureG);
      const len = p.getTotalLength();
      const g = mk("g", { opacity: 0 }, parent);
      mk("circle", { r: (o.r || 5) * 2.4, fill: color, opacity: 0.14 }, g);
      mk("circle", { r: o.r || 5, fill: color }, g);
      fx(at, dur, (v) => {
        if (v <= 0 || v >= 1) { g.setAttribute("opacity", 0); return; }
        const pt = p.getPointAtLength((o.reverse ? 1 - v : v) * len);
        g.setAttribute("opacity", v < 0.1 ? v / 0.1 : v > 0.9 ? (1 - v) / 0.1 : 1);
        g.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
      }, o.ease || "power1.inOut");
      return g;
    }
    function pulse(parent, x, y, w, h, color, at, dur = 1, r = 12) {
      const g = mk("g", { transform: `translate(${x} ${y})`, opacity: 0 }, parent);
      const inner = mk("g", {}, g);
      if (w === h && r >= w / 2) mk("circle", { r: w / 2, fill: "none", stroke: color, "stroke-width": 2.4 }, inner);
      else mk("rect", { x: -w / 2, y: -h / 2, width: w, height: h, rx: r, fill: "none", stroke: color, "stroke-width": 2.4 }, inner);
      fx(at, S(dur), (v) => {
        if (v <= 0 || v >= 1) { g.setAttribute("opacity", 0); return; }
        const e = easeOut(v);
        g.setAttribute("opacity", 0.8 * (1 - v));
        inner.setAttribute("transform", `scale(${1 + (e * 28) / w} ${1 + (e * 28) / h})`);
      });
    }
    const curveH = (a, b, bend = 0.5) => {
      const dx = (b.x - a.x) * bend;
      return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
    };
    const curveV = (a, b, bend = 0.5) => {
      const dy = (b.y - a.y) * bend;
      return `M ${a.x} ${a.y} C ${a.x} ${a.y + dy}, ${b.x} ${b.y - dy}, ${b.x} ${b.y}`;
    };
    function arrowHead(parent, x, y, angle, color, size = 9) {
      return mk("path", { d: `M${-size},${-size * 0.6} L0,0 L${-size},${size * 0.6}`, fill: "none", stroke: color, "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", transform: `translate(${x} ${y}) rotate(${angle})` }, parent);
    }
    // Small person pictogram with optional laptop
    function person(parent, x, y, sc = 1, color = th.ink, o = {}) {
      const g = mk("g", { transform: `translate(${x} ${y}) scale(${sc})` }, parent);
      mk("circle", { cx: 0, cy: -10, r: 7, fill: o.fill || "#fff", stroke: color, "stroke-width": 2 }, g);
      mk("path", { d: "M-13,14 C-13,0 13,0 13,14 Z", fill: o.fill || "#fff", stroke: color, "stroke-width": 2, "stroke-linejoin": "round" }, g);
      if (o.laptop) {
        mk("path", { d: "M-14,10 H14 L18,20 H-18 Z", fill: "#fff", stroke: color, "stroke-width": 2, "stroke-linejoin": "round" }, g);
        mk("rect", { x: -11, y: 1, width: 22, height: 11, rx: 1.5, fill: th.aiSoft, stroke: color, "stroke-width": 2 }, g);
      }
      return g;
    }

    // ── Screen layer: captions, eyebrows, data tags ─────────────────────────
    const capLayer = mk("g", {}, screenG);
    function caption(lines, at, hold, o = {}) {
      const size = o.size || 30;
      const font = { size, weight: o.key ? 600 : 500 };
      if (!Array.isArray(lines)) lines = measure(lines, font) > 1700 ? wrap(lines, 1500, font) : [lines];
      const lh = size * 1.3;
      const y0 = (o.y || 1008) - ((lines.length - 1) * lh) / 2 - (o.sub ? 18 : 0);
      const g = mk("g", { opacity: 0 }, capLayer);
      lines.forEach((l, i) => txt(g, l, W / 2, y0 + i * lh, { ...font, fill: o.key ? th.heading : th.ink, ls: "-0.005em" }));
      if (o.sub) txt(g, o.sub, W / 2, y0 + (lines.length - 1) * lh + size * 0.6 + 22, { size: 19, fill: o.subFill || th.muted, weight: 500 });
      const fi = S(0.7), fo = S(0.6);
      win(at, fi, hold, fo, (a) => {
        g.setAttribute("opacity", a);
        g.setAttribute("transform", `translate(0 ${(1 - a) * 10})`);
      });
      return at + fi + hold + fo;
    }

    const SCENE_IDS = ["ecosystem", "ai", "lifecycle", "investigation", "governance", "infra", "twoDims", "levels", "maturity", "matrix", "journey", "together", "vision"];
    const eyebrowG = mk("g", {}, screenG);
    const sceneMarks = [];
    function eyebrow(id, at, until) {
      const index = SCENE_IDS.indexOf(id);
      const label = L.scenes[id];
      sceneMarks.push({ id, label, time: at, end: until });
      tl.addLabel(id, at);
      const g = mk("g", { opacity: 0 }, eyebrowG);
      mk("line", { x1: 64, y1: 56, x2: 88, y2: 56, stroke: th.heading, "stroke-width": 2.4 }, g);
      txt(g, String(index + 1).padStart(2, "0"), 102, 56, { size: 14, mono: true, anchor: "start", fill: th.heading, weight: 600 });
      txt(g, label.toUpperCase(), 136, 56, { size: 14, mono: true, fill: th.muted, anchor: "start", ls: "0.2em" });
      win(at + S(0.1), S(0.5), Math.max(0, until - at - S(1.2)), S(0.5), (a) => g.setAttribute("opacity", a));
    }
    // Top-right data tag (ILLUSTRATIVE / TEMPLATE)
    function dataTag(kind, at, until) {
      const label = kind === "template" ? L.dataTag.template : L.dataTag[kind] || kind;
      const c = kind === "actual" ? th.positive : kind === "target" ? th.heading : "#8A5A00";
      const g = mk("g", { opacity: 0 }, screenG);
      chip(g, label, 1856, 56, { anchor: "end", size: 12, mono: true, h: 28, textFill: c, stroke: c, dash: "4 3", fill: "#fff", ls: "0.12em", weight: 600 });
      win(at + S(0.3), S(0.5), Math.max(0, until - at - S(1.3)), S(0.5), (a) => g.setAttribute("opacity", a));
    }

    function world() {
      const root = mk("g", {}, worlds);
      init(root, { opacity: 0 });
      return root;
    }
    // Tooltip text lives in data-tip; the page shows it on hover
    const tip = (el, s) => { if (el && s) el.setAttribute("data-tip", s); };

    let t = 0;
    // Key moments, exposed for the voice-over cue sheet
    const beats = {};
    const beat = (k, v) => { beats[k] = +v.toFixed(2); };

    // ═════════════════════════════════════════════════════════════════════════
    //  COMPONENT — four-pillar ecosystem + IT team hub + AI enablement layer
    // ═════════════════════════════════════════════════════════════════════════
    const PL = { eng: { cx: 470, cy: 300 }, infra: { cx: 1450, cy: 300 }, inv: { cx: 470, cy: 780 }, gov: { cx: 1450, cy: 780 } };
    const PW = 800, PH = 330, HUB = { x: 960, y: 540, r: 84 };
    const BAND = { x0: 40, x1: 1880, y0: 508, y1: 572 };

    function ecosystem() {
      const root = world();
      const cam = mk("g", {}, root);
      init(cam, { x: 0, y: 0, scale: 1, svgOrigin: "0 0" });
      const conn = mk("g", {}, cam);
      const panelsL = mk("g", {}, cam);
      const linksL = mk("g", {}, cam);
      const chipsL = mk("g", {}, cam);
      const bandL = mk("g", {}, cam);
      const hubL = mk("g", {}, cam);
      const fxL = mk("g", {}, cam);
      const E = { root, cam, conn, panelsL, linksL, chipsL, bandL, hubL, fxL, panels: {}, chips: {}, allChips: [] };

      // Connectors: pillars are linked to each other and to the team
      const corner = (dx, dy) => ({ x: HUB.x + dx * 59, y: HUB.y + dy * 59 });
      const connD = [
        `M 870 300 H 1050`, `M 870 780 H 1050`, `M 470 465 V 615`, `M 1450 465 V 615`,
        `M ${corner(-1, -1).x} ${corner(-1, -1).y} L 870 465`, `M ${corner(1, -1).x} ${corner(1, -1).y} L 1050 465`,
        `M ${corner(-1, 1).x} ${corner(-1, 1).y} L 870 615`, `M ${corner(1, 1).x} ${corner(1, 1).y} L 1050 615`,
      ];
      E.connPaths = connD.map((d) => mk("path", { d, fill: "none", stroke: "#BFCAC4", "stroke-width": 1.6, "stroke-dasharray": "5 5" }, conn));
      E.connPaths.forEach((p) => init(p, { opacity: 0 }));

      cfg.pillars.forEach((pd, pi) => {
        const id = pd.id, c = PL[id], col = PC[id];
        const outer = mk("g", { transform: `translate(${c.cx} ${c.cy})` }, panelsL);
        const g = mk("g", {}, outer);
        const bg = mk("rect", { x: -PW / 2, y: -PH / 2, width: PW, height: PH, rx: 18, fill: "#fff", stroke: th.line, "stroke-width": 1.2, filter: "url(#av-shadow)" }, g);
        const ring = mk("rect", { x: -PW / 2, y: -PH / 2, width: PW, height: PH, rx: 18, fill: "none", stroke: col.base, "stroke-width": 2.4 }, g);
        init(ring, { opacity: 0 });
        mk("rect", { x: -PW / 2, y: -PH / 2 + 24, width: 5, height: 32, rx: 2.5, fill: col.base }, g);
        txt(g, String(pi + 1).padStart(2, "0"), -PW / 2 + 30, -PH / 2 + 40, { size: 15, mono: true, fill: col.ink, anchor: "start", weight: 600 });
        txt(g, L.pillars[id].toUpperCase(), -PW / 2 + 64, -PH / 2 + 40, { size: 19, weight: 700, anchor: "start", ls: "0.06em" });
        hidden(g, { y: 16 });
        const chipG = mk("g", {}, chipsL);
        init(chipG, { opacity: 1 });
        const panel = { id, outer, g, ring, chipG, col, cx: c.cx, cy: c.cy, chips: [] };
        E.panels[id] = panel;

        const top = c.cy - PH / 2, left = c.cx - PW / 2;
        const addChips = (acts, x0, y0, maxW, o) => {
          const font = { size: o.size, weight: 500 };
          const widths = acts.map((a) => measure(L.activities[a.id], font) + 30);
          const pos = flow(widths, x0, y0, maxW, o.h + 12, 12);
          acts.forEach((a, i) => {
            const ch = chip(chipG, L.activities[a.id], pos[i].x, pos[i].y, { size: o.size, h: o.h, fill: col.soft, stroke: col.base, textFill: th.ink });
            ch.status = a.status;
            ch.id = a.id;
            ch.pillar = id;
            ch.aiRing = mk("rect", { x: -ch.w / 2 - 3, y: -ch.h / 2 - 3, width: ch.w + 6, height: ch.h + 6, rx: 13, fill: "none", stroke: th.ai, "stroke-width": 2 }, ch.g);
            init(ch.aiRing, { opacity: 0 });
            ch.badge = statusBadge(ch.g, a.status, ch.w / 2 - 4, -ch.h / 2 + 3, 8);
            init(ch.badge, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
            hidden(ch.g, { y: 8 });
            tip(ch.outer, `${L.activities[a.id]} — ${L.statusTitle}: ${L.statuses[a.status]}${TIPS[a.id] ? ". " + TIPS[a.id] : ""}`);
            panel.chips.push(ch);
            E.chips[a.id] = ch;
            E.allChips.push(ch);
          });
        };
        if (pd.groups) {
          pd.groups.forEach((gr, gi) => {
            const gx = left + 32 + gi * 378;
            txt(g, L.groups[gr.id].toUpperCase(), gx - c.cx, top + 84 - c.cy, { size: 12, mono: true, fill: col.ink, anchor: "start", ls: "0.14em", weight: 600 });
            if (gi === 1) mk("line", { x1: gx - 18 - c.cx, y1: top + 74 - c.cy, x2: gx - 18 - c.cx, y2: top + PH - 26 - c.cy, stroke: th.line, "stroke-width": 1.2 }, g);
            addChips(gr.activities, gx, top + 122, 350, { size: 14.5, h: 36 });
          });
        } else if (id === "eng") {
          addChips(pd.activities, left + 32, top + 124, PW - 64, { size: 19, h: 50 });
        } else {
          addChips(pd.activities, left + 32, top + 96, PW - 64, { size: 15, h: 38 });
        }
      });

      // Hub: the IT team (one engineer coding at its centre)
      const hubOuter = mk("g", { transform: `translate(${HUB.x} ${HUB.y})` }, hubL);
      E.hubRing = mk("circle", { r: HUB.r, fill: "#fff", stroke: th.heading, "stroke-width": 2.2, filter: "url(#av-shadow)" }, hubOuter);
      init(E.hubRing, { opacity: 0 });
      E.engineer = mk("g", {}, hubOuter);
      person(E.engineer, 0, -4, 1, th.heading, { laptop: true });
      E.codeLines = [0, 1, 2].map((i) => {
        const r = mk("rect", { x: 22, y: -22 + i * 8, width: [16, 22, 12][i], height: 3.6, rx: 1.8, fill: PC.eng.base }, hubOuter);
        init(r, { opacity: 0 });
        return r;
      });
      E.codingTag = mk("g", {}, hubOuter);
      chip(E.codingTag, L.intro.coding, 0, 34, { size: 8, h: 15, pad: 7, mono: true, textFill: PC.eng.ink, stroke: PC.eng.base, fill: PC.eng.soft, r: 7.5 });
      init(E.codingTag, { opacity: 0 });
      E.team = [];
      for (let i = 0; i < 6; i++) {
        const a = ((-90 + 30 + i * 60) * Math.PI) / 180;
        const p = person(hubOuter, Math.cos(a) * 56, Math.sin(a) * 54, 0.62, th.ink);
        const wrapG = mk("g", {}, hubOuter);
        wrapG.appendChild(p);
        hidden(wrapG, { scale: 0.4 });
        E.team.push(wrapG);
      }
      E.teamLabel = txt(hubL, L.intro.team, HUB.x, HUB.y - HUB.r - 24, { size: 13, mono: true, fill: th.heading, ls: "0.2em", weight: 600 });
      init(E.teamLabel, { opacity: 0 });

      // AI enablement layer: a band running through the team, across all pillars
      E.band = mk("g", {}, bandL);
      mk("rect", { x: BAND.x0, y: BAND.y0, width: BAND.x1 - BAND.x0, height: BAND.y1 - BAND.y0, rx: 32, fill: th.aiSoft, stroke: th.ai, "stroke-width": 1.4 }, E.band);
      glyph(E.band, "spark", BAND.x0 + 30, HUB.y, th.ai, 1);
      glyph(E.band, "spark", BAND.x1 - 30, HUB.y, th.ai, 1);
      init(E.band, { opacity: 0, scaleX: 0.05, transformOrigin: "50% 50%" });
      const caps = cfg.aiCapabilities;
      const half = Math.ceil(caps.length / 2);
      const placeRow = (ids, xa, xb) => {
        const ws = ids.map((c) => measure(L.capabilities[c], { size: 14.5, weight: 600 }) + 30);
        const gap = (xb - xa - sum(ws)) / (ids.length + 1);
        let x = xa + gap;
        return ids.map((c, i) => { const cx = x + ws[i] / 2; x += ws[i] + gap; return cx; });
      };
      const xsL = placeRow(caps.slice(0, half), BAND.x0 + 54, HUB.x - HUB.r - 8);
      const xsR = placeRow(caps.slice(half), HUB.x + HUB.r + 8, BAND.x1 - 54);
      E.caps = caps.map((c, i) => {
        const x = i < half ? xsL[i] : xsR[i - half];
        const p = chip(bandL, L.capabilities[c], x, HUB.y, { size: 14.5, h: 34, weight: 600, textFill: th.ai, stroke: th.ai, fill: "#fff", r: 17 });
        hidden(p.g, { scale: 0.6 });
        tip(p.outer, `${L.aiLayer} · ${L.capabilities[c]}`);
        return p;
      });
      // Links from the band to each chip (drawn later, wave by wave)
      E.links = {};
      E.allChips.forEach((ch) => {
        const above = ch.y < HUB.y;
        const from = { x: Math.max(BAND.x0 + 60, Math.min(BAND.x1 - 60, ch.x)), y: above ? BAND.y0 : BAND.y1 };
        const to_ = { x: ch.x, y: above ? ch.y + ch.h / 2 : ch.y - ch.h / 2 };
        const p = mk("path", { d: curveV(from, to_, 0.5), fill: "none", stroke: th.ai, "stroke-width": 1.5, "stroke-opacity": 0.55 }, linksL);
        const end = mk("circle", { cx: to_.x, cy: to_.y, r: 3.6, fill: th.ai }, linksL);
        init(end, { opacity: 0 });
        E.links[ch.id] = { p, end, from, to: to_ };
      });
      return E;
    }

    // Camera helpers on the ecosystem
    const camTo = (E, fx_, fy, s, at, dur, ease = "power2.inOut") => to(E.cam, { x: W / 2 - fx_ * s, y: H / 2 - fy * s, scale: s }, at, S(dur), ease);
    function connectLink(E, id, at, dur = 0.9) {
      const lk = E.links[id], ch = E.chips[id];
      if (!lk) return;
      drawIn(lk.p, at, S(dur));
      to(lk.end, { opacity: 1 }, at + S(dur * 0.85), S(0.25));
      to(ch.aiRing, { opacity: 1 }, at + S(dur * 0.8), S(0.4));
    }
    // Return to the ecosystem, highlight one pillar, dive into it
    function dive(E, id, at) {
      const others = Object.values(E.panels).filter((p) => p.id !== id);
      to(E.cam, { x: 0, y: 0, scale: 1 }, at, 0.001);
      to(E.root, { opacity: 1 }, at, S(0.6));
      others.forEach((p) => { fade(p.g, 0.22, at + S(0.7)); fade(p.chipG, 0.22, at + S(0.7)); });
      [E.linksL, E.bandL, E.hubL, E.conn].forEach((l) => { init(l, { opacity: 1 }); fade(l, 0.22, at + S(0.7)); });
      to(E.panels[id].ring, { opacity: 1 }, at + S(0.7), S(0.4));
      pulse(E.fxL, PL[id].cx, PL[id].cy, PW, PH, PC[id].base, at + S(1.0), 1.1, 18);
      camTo(E, PL[id].cx, PL[id].cy, 2.1, at + S(1.6), 1.5, "power2.in");
      to(E.root, { opacity: 0 }, at + S(2.6), S(0.5));
      // restore while invisible
      const r = at + S(3.2);
      others.forEach((p) => { fade(p.g, 1, r, 0.01); fade(p.chipG, 1, r, 0.01); });
      [E.linksL, E.bandL, E.hubL, E.conn].forEach((l) => fade(l, 1, r, 0.01));
      to(E.panels[id].ring, { opacity: 0 }, r, 0.001);
      return at + S(2.6);
    }

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 1 — Reveal the entire IT ecosystem
    // ═════════════════════════════════════════════════════════════════════════
    const E = ecosystem();
    init(E.root, { opacity: 1 });
    init(E.cam, { x: W / 2 - HUB.x * 3.4, y: H / 2 - HUB.y * 3.4, scale: 3.4 });
    const S1 = 0;
    const introT = mk("g", {}, screenG);
    txt(introT, L.intro.title, W / 2, 190, { size: 64, weight: 700, fill: th.heading, ls: "-0.01em" });
    txt(introT, L.intro.sub.toUpperCase(), W / 2, 258, { size: 17, mono: true, fill: th.muted, ls: "0.24em" });
    init(introT, { opacity: 0, y: 14 });
    show(introT, S1 + S(0.3), 1.0);
    to(E.codingTag, { opacity: 1 }, S1 + S(0.9), S(0.5));
    // typing
    E.codeLines.forEach((r, i) => {
      for (let rep = 0; rep < 3; rep++) {
        const at = S1 + S(0.8 + rep * 1.2 + i * 0.3);
        to(r, { opacity: 1 }, at, S(0.15));
        if (rep < 2) to(r, { opacity: 0 }, at + S(0.8), S(0.15));
      }
    });
    hide(introT, S1 + S(4.6), 0.6);
    camTo(E, HUB.x, HUB.y, 1.9, S1 + S(4.8), 2.4);
    to(E.hubRing, { opacity: 1 }, S1 + S(5.2), S(0.6));
    E.team.forEach((m, i) => show(m, S1 + S(5.6 + i * 0.12), 0.5, "back.out(2)"));
    to(E.teamLabel, { opacity: 1 }, S1 + S(6.2), S(0.5));
    to(E.codingTag, { opacity: 0 }, S1 + S(7.3), S(0.4));
    camTo(E, W / 2, H / 2, 1, S1 + S(7.6), 2.8);
    const tPan = S1 + S(8.6);
    const order = ["eng", "infra", "gov", "inv"];
    order.forEach((id, i) => show(E.panels[id].g, tPan + S(i * 0.35), 0.7));
    E.connPaths.forEach((p, i) => { to(p, { opacity: 1 }, tPan + S(1.2 + i * 0.08), S(0.4)); drawIn(p, tPan + S(1.2 + i * 0.08), S(0.9)); });
    order.forEach((id, i) => {
      E.panels[id].chips.forEach((ch, j) => show(ch.g, tPan + S(1.0 + i * 0.9 + j * 0.07), 0.45));
    });
    const build = E.chips.build;
    const tCode = tPan + S(5.2);
    pulse(E.fxL, build.x, build.y, build.w, build.h, PC.eng.base, tCode, 1.2, 12);
    const codeHere = mk("g", {}, E.fxL);
    chip(codeHere, L.codingHere, build.x, build.y - build.h / 2 - 17, { size: 12, h: 24, mono: true, textFill: "#fff", fill: PC.eng.ink, stroke: PC.eng.ink, r: 12, glyph: "code", glyphColor: "#fff", glyphScale: 0.6 });
    hidden(codeHere, { y: 6 });
    show(codeHere, tCode + S(0.2), 0.5);
    // interconnection: dots flowing between pillars
    E.connPaths.forEach((p, i) => {
      for (let r = 0; r < 2; r++) dot(E.fxL, p.getAttribute("d"), th.heading, tCode + S(0.5 + r * 2.2 + i * 0.25), S(1.4), { r: 4, reverse: (i + r) % 2 === 1 });
    });
    beat("s1.zoom", S1 + S(4.8)); beat("s1.pillars", tPan); beat("s1.code", tCode); beat("s1.cap", tCode + S(1.0));
    t = caption(L.cap.s1, tCode + S(1.0), HOLD("ecosystem"), { key: true });
    hide(codeHere, t - S(0.3), 0.4);
    eyebrow("ecosystem", S1, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 2 — AI across the entire ecosystem
    // ═════════════════════════════════════════════════════════════════════════
    const S2 = t;
    to(E.band, { opacity: 1, scaleX: 1 }, S2 + S(0.2), S(1.2), "power3.inOut");
    E.caps.forEach((c, i) => show(c.g, S2 + S(1.0 + i * 0.12), 0.5, "back.out(1.8)"));
    const tW = S2 + S(2.6);
    const waveGap = 1.5;
    cfg.aiWaves.forEach((wave, wi) => wave.forEach((id, j) => connectLink(E, id, tW + S(wi * waveGap + j * 0.12), 0.9)));
    caption(L.cap.s2a, tW + S(0.2), S(waveGap * 1.6));
    const tStat = tW + S(cfg.aiWaves.length * waveGap + 0.4);
    // Legend + template tag
    const legend = mk("g", {}, screenG);
    let lx = 600;
    txt(legend, L.statusTitle, lx, 104, { size: 12.5, mono: true, fill: th.heading, anchor: "start", ls: "0.16em", weight: 600 });
    lx += measure(L.statusTitle, { size: 12.5, mono: true }) + 40;
    ["operational", "emerging", "opportunity", "restricted", "notAssessed"].forEach((s) => {
      statusBadge(legend, s, lx, 104, 8);
      txt(legend, L.statuses[s], lx + 16, 104, { size: 14, anchor: "start", fill: th.ink });
      lx += measure(L.statuses[s], { size: 14 }) + 52;
    });
    init(legend, { opacity: 0 });
    E.allChips.forEach((ch, i) => to(ch.badge, { opacity: 1, scale: 1 }, tStat + S(0.3 + i * 0.025), S(0.35), "back.out(2)"));
    to(legend, { opacity: 1 }, tStat, S(0.6));
    // Production restriction callout
    const inc = E.chips.incidents;
    const lockG = mk("g", {}, E.fxL);
    chip(lockG, L.prodLock, PL.inv.cx, PL.inv.cy + PH / 2 - 32, { size: 14, h: 32, glyph: "lock", textFill: th.negative, stroke: th.negative, fill: "#FFF5F4", r: 16 });
    hidden(lockG, { y: 6 });
    const tLock = tStat + S(2.0);
    pulse(E.fxL, inc.x, inc.y, inc.w, inc.h, th.negative, tLock, 1.2, 12);
    show(lockG, tLock + S(0.2), 0.6);
    beat("s2.band", S2); beat("s2.waves", tW); beat("s2.status", tStat); beat("s2.lock", tLock);
    t = caption(L.cap.s2b, tLock + S(1.0), HOLD("ai"), { key: true });
    dataTag("template", tStat, t);
    to(legend, { opacity: 0 }, t - S(0.5), S(0.5));
    hide(lockG, t - S(0.5), 0.5);
    eyebrow("ai", S2, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  COMPONENT — segmented delivery timeline row
    // ═════════════════════════════════════════════════════════════════════════
    const TL = cfg.timelines;
    const phaseDays = (sc) => TL.phases.map((p) => sum(sc[p].map((c) => c[1])));
    const totalDays = (sc) => sum(phaseDays(sc));
    const humanDays = (sc) => sum(TL.phases.map((p) => sum(sc[p].filter((c) => c[0] === "human").map((c) => c[1]))));
    // validation (console only, never on screen)
    ["today", "codingOnly", "aiEnabled"].forEach((s) => {
      if (!TL[s]) return;
      TL.phases.forEach((p) => { if (!TL[s][p]) console.warn(`[ai-value] timelines.${s}.${p} missing`); });
    });

    // mode "kind": chunks coloured by kind of time; "phase": one colour per phase
    function ganttRow(parent, x0, y, pxDay, h, target, mode) {
      const g = mk("g", {}, parent);
      const phases = TL.phases.map((p) => {
        const pg = mk("g", {}, g);
        const chunks = (mode === "kind" ? target[p] : [[p === "wait" ? "wait" : p, sum(target[p].map((c) => c[1]))]]).map(([kd, d]) => {
          const isWait = kd === "wait";
          const color = mode === "kind" ? th.kinds[kd] : th.phases[kd] || th.phases[p];
          const r = mk("rect", { y: y - h / 2, height: h, fill: isWait ? "url(#av-hatch)" : color }, pg);
          return { r, d };
        });
        const sep = mk("rect", { y: y - h / 2 - 1, width: 2.5, height: h + 2, fill: "#fff" }, pg);
        const lbl = txt(pg, "", 0, y, { size: Math.min(16, h * 0.36), weight: 600, fill: p === "wait" ? th.muted : "#fff" });
        if (mode === "kind" && p !== "wait") { lbl.setAttribute("stroke", th.heading); lbl.setAttribute("stroke-width", 3); lbl.setAttribute("paint-order", "stroke"); }
        tip(pg, `${L.phases[p]}`);
        return { p, pg, chunks, sep, lbl, days: sum(target[p].map((c) => c[1])) };
      });
      const frame = mk("rect", { x: x0, y: y - h / 2, width: 0, height: h, rx: 6, fill: "none", stroke: th.line, "stroke-width": 1 }, g);
      // render(fromDays[], toDays[], v, reveal 0..1)
      function render(fromD, toD, v, reveal = 1) {
        let x = x0;
        const limit = x0 + reveal * pxDay * sum(fromD.map((d, i) => lerp(d, toD[i], v)));
        phases.forEach((ph, i) => {
          const days = lerp(fromD[i], toD[i], v);
          const w = days * pxDay;
          let cx = x;
          const tot = sum(ph.chunks.map((c) => c.d)) || 1;
          ph.chunks.forEach((c) => {
            const cw = (c.d / tot) * w;
            const visW = Math.max(0, Math.min(cw, limit - cx));
            c.r.setAttribute("x", cx);
            c.r.setAttribute("width", Math.max(0, visW));
            cx += cw;
          });
          ph.sep.setAttribute("x", x + w - 1.25);
          ph.sep.setAttribute("opacity", x + w <= limit + 0.5 && i < phases.length - 1 ? 1 : 0);
          const shown = Math.round(days * 2) / 2;
          ph.lbl.textContent = w > 34 ? num(shown) + (L.lifecycle.days || "d") : "";
          ph.lbl.setAttribute("x", x + w / 2);
          ph.lbl.setAttribute("opacity", x + w / 2 < limit ? 1 : 0);
          x += w;
        });
        frame.setAttribute("width", Math.max(0, Math.min(x, limit) - x0));
        return x;
      }
      return { g, phases, render, frame };
    }

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 3 — Transform the engineering lifecycle
    // ═════════════════════════════════════════════════════════════════════════
    const S3 = t;
    camTo(E, PL.eng.cx, PL.eng.cy, 2.2, S3, 1.5, "power2.in");
    to(E.root, { opacity: 0 }, S3 + S(0.9), S(0.6));
    const LC = world();
    const lcIn = mk("g", {}, LC);
    init(lcIn, { scale: 0.94, transformOrigin: "960px 540px" });
    to(LC, { opacity: 1 }, S3 + S(1.2), S(0.7));
    to(lcIn, { scale: 1 }, S3 + S(1.2), S(1.2), "power2.out");
    const stages = cfg.lifecycle;
    const cw = 1800 / stages.length, chY = 200, chH = 84;
    const chev = {};
    stages.forEach((id, i) => {
      const x = 60 + i * cw;
      const g = mk("g", {}, lcIn);
      const pt = 14, w = cw - 6;
      const first = i === 0, last = i === stages.length - 1;
      const d = `M ${x} ${chY - chH / 2} H ${x + w - pt} L ${x + w} ${chY} L ${x + w - pt} ${chY + chH / 2} H ${x} ${first ? "" : `L ${x + pt} ${chY}`} Z`;
      const fillC = last ? th.heading : first ? "#fff" : PC.eng.soft;
      mk("path", { d, fill: fillC, stroke: last ? th.heading : PC.eng.base, "stroke-width": 1.3, "stroke-dasharray": first ? "4 3" : null, "stroke-linejoin": "round" }, g);
      para(g, L.lifecycle.stages[id], x + w / 2 + (first ? 0 : 5), chY, w - 34, { size: 15, weight: 600, fill: last ? "#fff" : th.ink, vcenter: true, lh: 18 });
      hidden(g, { x: -10 });
      show(g, S3 + S(1.6 + i * 0.12), 0.5);
      const spark = mk("g", {}, lcIn);
      mk("circle", { cx: x + w / 2, cy: chY - chH / 2 - 2, r: 13, fill: th.ai }, spark);
      glyph(spark, "spark", x + w / 2, chY - chH / 2 - 2, "#fff", 0.62);
      hidden(spark, { scale: 0.3 });
      tip(g, L.lifecycle.stages[id]);
      chev[id] = { g, x: x + w / 2, spark };
    });
    const docY = 278;
    const docG = mk("g", {}, lcIn);
    mk("rect", { x: 60, y: docY - 15, width: 1794, height: 30, rx: 15, fill: th.bgSoft, stroke: th.line, "stroke-dasharray": "5 4" }, docG);
    glyph(docG, "doc", 84, docY, th.muted, 0.75);
    txt(docG, L.lifecycle.documentation, 960, docY, { size: 12.5, mono: true, fill: th.muted, ls: "0.12em" });
    const docSpark = mk("g", {}, lcIn);
    mk("circle", { cx: 1830, cy: docY, r: 11, fill: th.ai }, docSpark);
    glyph(docSpark, "spark", 1830, docY, "#fff", 0.5);
    hidden(docSpark, { scale: 0.3 });
    hidden(docG, { y: -6 });
    show(docG, S3 + S(3.0), 0.6);
    const ongY = 352;
    const ongG = mk("g", {}, lcIn);
    txt(ongG, L.lifecycle.ongoingTitle, 60, ongY, { size: 12.5, mono: true, fill: th.heading, anchor: "start", ls: "0.16em", weight: 600 });
    let ox = 60 + measure(L.lifecycle.ongoingTitle, { size: 12.5, mono: true, ls: "0.16em" }) + 46;
    const ongChips = {};
    glyph(ongG, "loop", ox - 22, ongY, th.heading, 0.8);
    cfg.ongoing.forEach((id) => {
      const c = chip(ongG, L.lifecycle.ongoing[id], ox, ongY, { anchor: "start", size: 14, h: 32, fill: "#fff", stroke: PC.eng.base });
      ongChips[id] = c;
      ox += c.w + 12;
    });
    hidden(ongG, { y: -6 });
    show(ongG, S3 + S(3.4), 0.6);

    // Gantt rows
    const pxDay = 76, gx0 = 400;
    const rowsY = { today: 500, codingOnly: 610, aiEnabled: 720 };
    const rowH = 50;
    const rows = {};
    const dToday = phaseDays(TL.today);
    ["today", "codingOnly", "aiEnabled"].forEach((rid) => {
      const g = mk("g", {}, lcIn);
      init(g, { opacity: 0 });
      const y = rowsY[rid];
      txt(g, L.lifecycle.rows[rid], 60, y, { size: 19, weight: 700, anchor: "start", fill: rid === "aiEnabled" ? th.heading : th.ink });
      const sub = txt(g, "", gx0, y + 42, { size: 13, mono: true, anchor: "start", fill: th.muted });
      const row = ganttRow(g, gx0, y, pxDay, rowH, TL[rid], "kind");
      const total = txt(g, "", 0, y, { size: 22, weight: 700, anchor: "start", fill: th.ink });
      rows[rid] = { g, row, sub, total, y, days: phaseDays(TL[rid]) };
    });
    // phase names above the "today" row
    const phLbl = mk("g", {}, lcIn);
    let px = gx0;
    TL.phases.forEach((p, i) => {
      const w = dToday[i] * pxDay;
      txt(phLbl, L.phases[p], px + w / 2, rowsY.today - 42, { size: 12.5, fill: th.muted, weight: 600 });
      px += w;
    });
    init(phLbl, { opacity: 0 });
    const legendK = mk("g", {}, lcIn);
    let kx = gx0;
    ["human", "auto", "machine", "wait"].forEach((kd) => {
      mk("rect", { x: kx, y: 812, width: 26, height: 16, rx: 3, fill: kd === "wait" ? "url(#av-hatch)" : th.kinds[kd] }, legendK);
      txt(legendK, L.lifecycle.kinds[kd], kx + 36, 820, { size: 15, anchor: "start" });
      kx += measure(L.lifecycle.kinds[kd], { size: 15 }) + 80;
    });
    init(legendK, { opacity: 0 });
    const rowSub = (rid) => `${num(totalDays(TL[rid]))} ${L.lifecycle.days} ${L.lifecycle.elapsed} · ${num(humanDays(TL[rid]))} ${L.lifecycle.effort}`;
    function buildRow(rid, at, dur, contract) {
      const R = rows[rid];
      to(R.g, { opacity: 1 }, at, S(0.4));
      const fromD = contract ? dToday : R.days;
      fx(at, S(dur), (v) => {
        const reveal = contract ? 1 : easeInOut(v);
        const x = R.row.render(fromD, R.days, contract ? 0 : 1, reveal);
        R.total.setAttribute("x", x + 14);
        R.total.textContent = reveal >= 1 ? `${num(sum(fromD))} ${L.lifecycle.days}` : "";
      });
      if (contract) {
        const tc = at + S(dur) + S(0.4);
        fx(tc, S(1.6), (v) => {
          const e = easeInOut(v);
          const x = R.row.render(dToday, R.days, e, 1);
          R.total.setAttribute("x", x + 14);
          R.total.textContent = `${num(Math.round(lerp(sum(dToday), sum(R.days), e) * 2) / 2)} ${L.lifecycle.days}`;
        });
        R.sub.textContent = rowSub(rid);
        init(R.sub, { opacity: 0 });
        to(R.sub, { opacity: 1 }, tc + S(1.6), S(0.5));
        return tc + S(1.6);
      }
      R.sub.textContent = rowSub(rid);
      init(R.sub, { opacity: 0 });
      to(R.sub, { opacity: 1 }, at + S(dur), S(0.5));
      return at + S(dur);
    }
    // requirement token travels along the lifecycle
    const tok = mk("g", {}, lcIn);
    mk("rect", { x: -24, y: -14, width: 48, height: 28, rx: 6, fill: th.heading }, tok);
    txt(tok, L.lifecycle.requirement, 0, 0.5, { size: 12, mono: true, fill: "#fff", weight: 600 });
    tok.setAttribute("opacity", 0);
    const tTok = S3 + S(4.4);
    to(phLbl, { opacity: 1 }, tTok, S(0.5));
    to(legendK, { opacity: 1 }, tTok, S(0.5));
    const travel = (at, dur) => fx(at, dur, (v) => {
      if (v <= 0 || v >= 1) { tok.setAttribute("opacity", v >= 1 ? 0 : 0); return; }
      const xx = 60 + cw / 2 + easeInOut(v) * (cw * (stages.length - 1));
      tok.setAttribute("opacity", v < 0.05 ? v / 0.05 : v > 0.95 ? (1 - v) / 0.05 : 1);
      tok.setAttribute("transform", `translate(${xx} ${chY + chH / 2 + 2})`);
    });
    travel(tTok, S(5));
    let tr = buildRow("today", tTok, 5);
    // AI on coding only
    const tCod = tr + S(0.8);
    show(chev.dev.spark, tCod, 0.5, "back.out(2)");
    pulse(lcIn, chev.dev.x, chY, cw - 6, chH, th.ai, tCod + S(0.2), 1.1, 6);
    travel(tCod + S(0.6), S(3.6));
    tr = buildRow("codingOnly", tCod + S(0.6), 1.2, true);
    const devGain = Math.round((1 - phaseDays(TL.codingOnly)[1] / dToday[1]) * 100);
    const delGain = Math.round((1 - totalDays(TL.codingOnly) / totalDays(TL.today)) * 100);
    const gainG = mk("g", {}, lcIn);
    const gx = gx0 + measure(rowSub("codingOnly"), { size: 13, mono: true }) + 28;
    chip(gainG, fill(L.lifecycle.codingGain, { a: devGain, b: delGain }), gx, rowsY.codingOnly + 42, { anchor: "start", size: 14, h: 30, mono: true, textFill: th.negative, stroke: th.negative, fill: "#FFF5F4", r: 17 });
    hidden(gainG, { x: -10 });
    show(gainG, tr + S(0.1), 0.6);
    const tCap3 = caption(fill(L.cap.s3a, { a: devGain, b: delGain }), tr + S(0.4), S(3.4));
    // AI across the lifecycle
    const tAll = tCap3 - S(0.4);
    cfg.lifecycleAI.forEach((id, i) => { if (id !== "dev") show(chev[id].spark, tAll + S(i * 0.22), 0.45, "back.out(2)"); });
    show(docSpark, tAll + S(1.6), 0.45, "back.out(2)");
    ["monitoring", "run", "maintenance"].forEach((id, i) => {
      const c = ongChips[id];
      const sp = mk("g", {}, lcIn);
      mk("circle", { cx: c.x + c.w / 2 - 2, cy: ongY - c.h / 2 + 2, r: 9, fill: th.ai }, sp);
      glyph(sp, "spark", c.x + c.w / 2 - 2, ongY - c.h / 2 + 2, "#fff", 0.42);
      hidden(sp, { scale: 0.3 });
      show(sp, tAll + S(1.8 + i * 0.2), 0.45, "back.out(2)");
    });
    travel(tAll + S(2.4), S(2.8));
    tr = buildRow("aiEnabled", tAll + S(2.4), 1.0, true);
    beat("s3.start", S3); beat("s3.token", tTok); beat("s3.coding", tCod); beat("s3.all", tAll); beat("s3.cap", tr + S(0.5));
    t = caption(L.cap.s3b, tr + S(0.5), HOLD("lifecycle"), { key: true });
    dataTag("illustrative", S3 + S(4.4), t);
    hide(LC, t - S(0.6), 0.6);
    eyebrow("lifecycle", S3, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 4 — Investigation & unplanned activities
    // ═════════════════════════════════════════════════════════════════════════
    const S4 = t;
    const IV = L.investigation;
    const tIv = dive(E, "inv", S4);
    const IW = world();
    to(IW, { opacity: 1 }, tIv, S(0.7));
    const A = mk("g", {}, IW);          // phase A + B diagram
    init(A, { opacity: 1 });
    const amber = PC.inv;
    const reqs = IV.requests.map((s, i) => {
      const c = chip(A, s, 70, 196 + i * 86, { anchor: "start", size: 15, h: 40, fill: amber.soft, stroke: amber.base, glyph: i === 0 ? "alert" : "doc", glyphColor: amber.ink });
      hidden(c.g, { x: -60 });
      show(c.g, tIv + S(0.4 + i * 0.14), 0.5);
      return c;
    });
    const engY = [300, 540, 780];
    const engs = engY.map((y) => {
      const g = mk("g", { transform: `translate(780 ${y})` }, A);
      const inner = mk("g", {}, g);
      mk("circle", { r: 46, fill: "#fff", stroke: th.line, "stroke-width": 1.4, filter: "url(#av-shadow)" }, inner);
      person(inner, 0, 0, 1.15, th.ink, { laptop: true });
      hidden(inner, { scale: 0.6 });
      show(inner, tIv + S(0.9), 0.6, "back.out(1.6)");
      return { g, inner, x: 780, y };
    });
    const sysIcons = ["code", "doc", "db", "pulse", "doc", "chart"];
    const sys = IV.systems.map((s, i) => {
      const y = 190 + i * 118;
      const b = box(A, { x: 1640, y, w: 330, h: 80, r: 14 });
      glyph(b.content, sysIcons[i], -130, 0, th.infra || PC.infra.base, 1.1);
      txt(b.content, s, -100, 0, { size: 17, weight: 600, anchor: "start" });
      hidden(b.g, { x: 40 });
      show(b.g, tIv + S(1.0 + i * 0.1), 0.5);
      return { ...b, L: { x: 1475, y } };
    });
    // Phase A: requests interrupt engineers, manual hunting
    const tA = tIv + S(2.2);
    const tangle = mk("g", {}, A);
    init(tangle, { opacity: 1 });
    const flash = [];
    reqs.forEach((r, i) => {
      const e = engs[i % 3];
      const d = curveH({ x: r.R.x + 4, y: r.y }, { x: e.x - 50, y: e.y });
      dot(A, d, amber.base, tA + S(i * 0.55), S(1.0), { r: 6 });
      pulse(A, e.x, e.y, 92, 92, amber.base, tA + S(i * 0.55 + 0.95), 0.8, 46);
      if (i < 3) {
        const fl = mk("g", {}, A);
        chip(fl, IV.interrupt, e.x, e.y - 66, { size: 12, h: 22, mono: true, textFill: amber.ink, stroke: amber.base, fill: amber.soft, r: 11 });
        hidden(fl, { y: 6 });
        flash.push(fl);
        win(tA + S(i * 0.55 + 0.9), S(0.3), S(2.2), S(0.4), (a) => fl.setAttribute("opacity", a));
      }
    });
    // every engineer hunts in several systems
    const huntPairs = [[0, 0], [0, 1], [0, 2], [0, 4], [1, 1], [1, 3], [1, 2], [1, 5], [1, 0], [2, 5], [2, 4], [2, 2], [2, 3], [2, 1]];
    huntPairs.forEach(([ei, si], j) => {
      const e = engs[ei], s = sys[si];
      const d = curveH({ x: e.x + 50, y: e.y }, s.L, 0.45);
      const p = mk("path", { d, fill: "none", stroke: amber.base, "stroke-opacity": 0.45, "stroke-width": 1.4 }, tangle);
      drawIn(p, tA + S(1.6 + j * 0.16), S(0.6));
      dot(tangle, d, amber.ink, tA + S(2.0 + j * 0.3), S(1.1), { r: 4, reverse: j % 2 === 0 });
    });
    const swG = mk("g", {}, A);
    const swN = txt(swG, "0", 780, 905, { size: 30, weight: 700, fill: amber.ink, anchor: "end" });
    txt(swG, IV.switches, 792, 905, { size: 15, mono: true, fill: th.muted, anchor: "start" });
    swN.setAttribute("x", 772);
    init(swG, { opacity: 0 });
    to(swG, { opacity: 1 }, tA + S(1.8), S(0.4));
    counter(swN, 0, 27, tA + S(1.8), S(5), (v) => String(Math.round(v)));
    const tB0 = caption(IV && L.cap.s4a, tA + S(2.0), S(4.6));
    // Phase B: assistant + authorized MCP tools
    const tB = tB0 - S(0.3);
    fade(tangle, 0, tB, 0.6);
    fade(swG, 0, tB, 0.6);
    engs.forEach((e, i) => to(e.inner, { x: 900 + (i - 1) * 120 - e.x, y: 790 - e.y, scale: 0.8 }, tB + S(0.2), S(1.2)));
    const asst = box(A, { x: 900, y: 450, w: 380, h: 120, r: 18, stroke: th.ai, sw: 2 });
    glyph(asst.content, "spark", -150, 0, th.ai, 1.4);
    para(asst.content, IV.assistant, 20, 0, 290, { size: 17, weight: 700, fill: th.ai, vcenter: true, ls: "0.06em", lh: 22 });
    hidden(asst.g, { scale: 0.85 });
    show(asst.g, tB + S(0.6), 0.7, "back.out(1.4)");
    const mcpB = box(A, { x: 1300, y: 485, w: 120, h: 720, r: 16, fill: th.aiSoft, stroke: th.ai });
    const mcpLbl = mk("g", { transform: "rotate(-90)" }, mcpB.content);
    txt(mcpLbl, IV.mcp, 0, 0, { size: 14, mono: true, fill: th.ai, weight: 600, ls: "0.16em" });
    hidden(mcpB.g, { scaleY: 0.2 });
    show(mcpB.g, tB + S(0.9), 0.7);
    to(mcpB.g, { scaleY: 1 }, tB + S(0.9), S(0.7));
    const orderly = mk("g", {}, A);
    init(orderly, { opacity: 1 });
    reqs.forEach((r, i) => {
      const d = curveH({ x: r.R.x + 4, y: r.y }, { x: 710, y: 450 + (i - 3.5) * 9 }, 0.55);
      const p = mk("path", { d, fill: "none", stroke: amber.base, "stroke-opacity": 0.5, "stroke-width": 1.4 }, orderly);
      drawIn(p, tB + S(1.4 + i * 0.06), S(0.7));
    });
    const a2m = mk("path", { d: "M 1090 450 H 1240", fill: "none", stroke: th.ai, "stroke-width": 2 }, orderly);
    drawIn(a2m, tB + S(1.6), S(0.5));
    sys.forEach((s, i) => {
      const p = mk("path", { d: `M 1360 ${s.y} H 1475`, fill: "none", stroke: th.ai, "stroke-width": 1.8 }, orderly);
      drawIn(p, tB + S(1.8 + i * 0.08), S(0.4));
      const plug = mk("g", {}, orderly);
      mk("circle", { cx: 1360, cy: s.y, r: 11, fill: "#fff", stroke: th.ai, "stroke-width": 1.6 }, plug);
      glyph(plug, "plug", 1360, s.y + 1, th.ai, 0.62);
      hidden(plug, { scale: 0.3 });
      show(plug, tB + S(1.9 + i * 0.08), 0.4, "back.out(2)");
      const lk = mk("g", {}, orderly);
      glyph(lk, "lock", 1790, s.y, th.muted, 0.8);
      hidden(lk);
      show(lk, tB + S(2.6 + i * 0.05), 0.4);
    });
    const ro = txt(A, IV.readOnly, 1640, 900, { size: 13.5, mono: true, fill: th.muted });
    init(ro, { opacity: 0 });
    to(ro, { opacity: 1 }, tB + S(2.8), S(0.5));
    const hv = mk("path", { d: "M 900 512 V 735", fill: "none", stroke: th.heading, "stroke-width": 1.8, "stroke-dasharray": "6 5" }, orderly);
    drawIn(hv, tB + S(2.2), S(0.8));
    const hvLbl = chip(A, IV.flow[6], 900, 870, { size: 14, h: 32, glyph: "user", textFill: th.heading, stroke: th.heading, r: 16 });
    hidden(hvLbl.g, { y: 8 });
    show(hvLbl.g, tB + S(2.6), 0.5);
    for (let r = 0; r < 3; r++) {
      const tt = tB + S(3.2 + r * 1.1);
      dot(orderly, curveH({ x: reqs[r * 3].R.x + 4, y: reqs[r * 3].y }, { x: 710, y: 450 }, 0.55), amber.base, tt, S(0.9), { r: 5 });
      dot(orderly, "M 1090 450 H 1240", th.ai, tt + S(0.9), S(0.4), { r: 5 });
      dot(orderly, `M 1360 ${sys[(r * 2) % 6].y} H 1475`, th.ai, tt + S(1.2), S(0.5), { r: 5, reverse: true });
    }
    // Phase C: workflow, reductions, released capacity
    const tC = tB + S(7.4);
    hide(A, tC, 0.6);
    const C = mk("g", {}, IW);
    const flowY = 236;
    const fw = 1800 / IV.flow.length;
    const fSteps = IV.flow.map((s, i) => {
      const x = 60 + fw * i + fw / 2;
      const human = i === 6;
      const b = box(C, { x, y: flowY, w: fw - 26, h: 86, r: 14, stroke: human ? th.heading : i === 2 || i === 3 ? th.ai : th.line, sw: human ? 2.2 : 1.3, fill: human ? th.aiSoft : "#fff" });
      glyph(b.content, ["alert", "search", "spark", "plug", "stack", "pulse", "user", "check"][i], 0, -20, human ? th.heading : i === 0 ? amber.ink : th.ai, 1);
      para(b.content, s, 0, 14, fw - 46, { size: 14, weight: 600, vcenter: false, lh: 17 });
      hidden(b.g, { y: 10 });
      show(b.g, tC + S(0.6 + i * 0.16), 0.5);
      if (i < IV.flow.length - 1) {
        const ar = mk("g", {}, C);
        arrowHead(ar, x + fw / 2 + 2, flowY, 0, th.faint, 7);
        hidden(ar);
        show(ar, tC + S(0.7 + i * 0.16), 0.4);
      }
      return { b, x };
    });
    const ftok = mk("g", {}, C);
    mk("circle", { r: 9, fill: amber.base, stroke: "#fff", "stroke-width": 2.5 }, ftok);
    ftok.setAttribute("opacity", 0);
    fx(tC + S(2.2), S(4.2), (v) => {
      if (v <= 0 || v >= 1) { ftok.setAttribute("opacity", 0); return; }
      ftok.setAttribute("opacity", 1);
      ftok.setAttribute("transform", `translate(${60 + fw / 2 + easeInOut(v) * fw * (IV.flow.length - 1)} ${flowY + 52})`);
    });
    pulse(C, fSteps[6].x, flowY, fw - 26, 86, th.heading, tC + S(5.3), 1.2, 14);
    // reductions
    const redG = mk("g", {}, C);
    txt(redG, IV.reduceTitle, 70, 380, { size: 13, mono: true, fill: th.heading, anchor: "start", ls: "0.16em", weight: 600 });
    const redBars = IV.reduce.map((s, i) => {
      const y = 430 + i * 74;
      txt(redG, s, 70, y, { size: 17, anchor: "start", weight: 500 });
      mk("rect", { x: 70, y: y + 20, width: 560, height: 12, rx: 6, fill: th.bgSoft }, redG);
      const bar = mk("rect", { x: 70, y: y + 20, width: 560, height: 12, rx: 6, fill: amber.base }, redG);
      return bar;
    });
    init(redG, { opacity: 0 });
    const tRed = tC + S(3.0);
    to(redG, { opacity: 1 }, tRed, S(0.5));
    const redTo = [0.4, 0.45, 0.55, 0.5, 0.6];
    redBars.forEach((b, i) => {
      fx(tRed + S(1.4 + i * 0.25), S(1.4), (v) => {
        const e = easeInOut(v);
        b.setAttribute("width", 560 * lerp(1, redTo[i], e));
        b.setAttribute("fill", v > 0.5 ? th.ai : amber.base);
      });
    });
    // capacity bar
    const capG = mk("g", {}, C);
    const cx0 = 820, cwid = 1030, cy = 470;
    txt(capG, IV.capacityTitle, cx0, 380, { size: 13, mono: true, fill: th.heading, anchor: "start", ls: "0.16em", weight: 600 });
    const planned = mk("rect", { x: cx0, y: cy - 30, height: 60, fill: PC.eng.base }, capG);
    const unpl = mk("rect", { y: cy - 30, height: 60, fill: amber.base }, capG);
    const relz = mk("rect", { y: cy - 30, height: 60, fill: th.heading }, capG);
    const tPl = txt(capG, IV.planned, cx0 + 20, cy, { size: 16, weight: 600, fill: "#fff", anchor: "start" });
    const tUn = txt(capG, IV.unplanned, 0, cy, { size: 16, weight: 600, fill: "#fff" });
    const tRel = txt(capG, IV.released, 0, cy + 54, { size: 15, weight: 700, fill: th.heading });
    const rvW = IV.reinvest.map((s) => measure(s, { size: 16 }) + 54);
    const rvGap = (cwid - sum(rvW)) / (IV.reinvest.length - 1);
    let rvx = cx0;
    const reinv = IV.reinvest.map((s, i) => {
      const x_ = rvx; rvx += rvW[i] + rvGap;
      const c = chip(capG, s, x_, 660, { anchor: "start", size: 16, h: 42, glyph: ["code", "flag", "gear", "stack"][i], textFill: th.heading, stroke: th.heading, fill: "#fff" });
      hidden(c.g, { y: 10 });
      return c;
    });
    init(capG, { opacity: 0 });
    const tCap = tRed + S(0.6);
    to(capG, { opacity: 1 }, tCap, S(0.5));
    const unFrom = 0.4, unTo = 0.25;
    fx(tCap + S(1.6), S(1.8), (v) => {
      const e = easeInOut(v);
      const un = lerp(unFrom, unTo, e);
      const pw = cwid * (1 - unFrom);
      planned.setAttribute("width", pw);
      relz.setAttribute("x", cx0 + pw);
      relz.setAttribute("width", cwid * (unFrom - un));
      unpl.setAttribute("x", cx0 + pw + cwid * (unFrom - un));
      unpl.setAttribute("width", cwid * un);
      tUn.setAttribute("x", cx0 + pw + cwid * (unFrom - un) + (cwid * un) / 2);
      tRel.setAttribute("x", cx0 + pw + (cwid * (unFrom - un)) / 2);
      tRel.setAttribute("opacity", e);
    });
    const relPaths = reinv.map((c, i) => {
      const p = mk("path", { d: curveV({ x: cx0 + cwid * 0.675, y: cy + 72 }, { x: c.x, y: c.y - 21 }, 0.55), fill: "none", stroke: th.heading, "stroke-width": 1.5, "stroke-dasharray": "5 4" }, capG);
      drawIn(p, tCap + S(3.6 + i * 0.15), S(0.6));
      show(c.g, tCap + S(3.9 + i * 0.15), 0.5);
      return p;
    });
    void relPaths; void tPl;
    beat("s4.start", S4); beat("s4.requests", tA); beat("s4.assistant", tB); beat("s4.flow", tC); beat("s4.capacity", tCap); beat("s4.cap", tCap + S(4.6));
    t = caption(L.cap.s4b, tCap + S(4.6), HOLD("investigation"), { key: true });
    dataTag("illustrative", tC, t);
    hide(IW, t - S(0.6), 0.6);
    eyebrow("investigation", S4, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 5 — Bureaucracy & governance
    // ═════════════════════════════════════════════════════════════════════════
    const S5 = t;
    const GV = L.governance, GD = cfg.governance, purple = PC.gov;
    const tGv = dive(E, "gov", S5);
    const GW = world();
    to(GW, { opacity: 1 }, tGv, S(0.7));
    txt(GW, GV.processesTitle, 60, 128, { size: 13, mono: true, fill: purple.ink, anchor: "start", ls: "0.16em", weight: 600 });
    const pWidths = GV.processes.map((s) => measure(s, { size: 15 }) + 30);
    const pPos = flow(pWidths, 60, 176, 1800, 50, 12);
    GV.processes.forEach((s, i) => {
      const c = chip(GW, s, pPos[i].x, pPos[i].y, { size: 15, h: 38, fill: purple.soft, stroke: purple.base });
      hidden(c.g, { y: 8 });
      show(c.g, tGv + S(0.3 + i * 0.08), 0.45);
    });
    // manual activities
    const engG = mk("g", {}, GW);
    const eg = mk("g", { transform: "translate(130 420)" }, engG);
    mk("circle", { r: 50, fill: "#fff", stroke: th.line, "stroke-width": 1.4, filter: "url(#av-shadow)" }, eg);
    person(eg, 0, 0, 1.2, th.ink, { laptop: true });
    hidden(engG, { scale: 0.7 });
    show(engG, tGv + S(1.2), 0.6);
    const manual = GV.manual.map((s, i) => {
      const c = chip(GW, s, 220, 318 + i * 50, { anchor: "start", size: 15, h: 38, glyph: i === 4 ? "hourglass" : ["search", "doc", "list", "users"][i], textFill: i === 4 ? th.muted : th.ink, stroke: i === 4 ? th.waiting : purple.base, dash: i === 4 ? "4 3" : null });
      hidden(c.g, { x: -12 });
      show(c.g, tGv + S(1.6 + i * 0.3), 0.45);
      return c;
    });
    // AI helps (appear with row 2)
    const aiH = mk("g", {}, GW);
    txt(aiH, "AI", 760, 300, { size: 13, mono: true, fill: th.ai, anchor: "start", ls: "0.16em", weight: 700 });
    GV.aiHelps.forEach((s, i) => {
      const c = chip(aiH, s, 760 + (i % 2) * 300, 340 + Math.floor(i / 2) * 50, { anchor: "start", size: 14.5, h: 36, glyph: "spark", glyphColor: th.ai, textFill: th.ai, stroke: th.ai, r: 18 });
      void c;
    });
    init(aiH, { opacity: 0 });
    // approval queue
    const qG = mk("g", {}, GW);
    txt(qG, GV.queue, 1600, 300, { size: 13, mono: true, fill: purple.ink, ls: "0.16em", weight: 600 });
    const gate = mk("g", { transform: "translate(1600 380)" }, qG);
    mk("rect", { x: -70, y: -42, width: 140, height: 84, rx: 14, fill: purple.soft, stroke: purple.base, "stroke-width": 1.6 }, gate);
    glyph(gate, "shield", 0, -6, purple.ink, 1.6);
    const tickets = [];
    for (let i = 0; i < 7; i++) {
      const tk = mk("g", {}, qG);
      mk("rect", { x: 1600 - 26, y: 444 + i * 26, width: 52, height: 20, rx: 4, fill: "#fff", stroke: purple.base, "stroke-width": 1.3 }, tk);
      mk("path", { d: `M ${1600 - 16} ${454 + i * 26} H ${1600 + 12}`, stroke: purple.base, "stroke-width": 1.3 }, tk);
      hidden(tk, { y: 10 });
      tickets.push(tk);
    }
    init(qG, { opacity: 0 });
    // effort vs waiting bars
    const maxD = GD.today.effort + GD.today.waiting;
    const gpx = 980 / maxD, bx0 = 420;
    const gRows = ["today", "assisted", "redesign"].map((rid, i) => {
      const y = 640 + i * 96;
      const g = mk("g", {}, GW);
      txt(g, GV.rows[rid], 60, y, { size: 19, weight: 700, anchor: "start", fill: i === 2 ? th.heading : th.ink });
      const eff = mk("rect", { x: bx0, y: y - 22, height: 44, rx: 4, fill: purple.base }, g);
      const wt = mk("rect", { y: y - 22, height: 44, rx: 4, fill: "url(#av-hatch)", stroke: th.waiting }, g);
      const eT = txt(g, "", 0, y, { size: 15, weight: 700, fill: "#fff" });
      const wT = txt(g, "", 0, y, { size: 15, weight: 700, fill: th.muted });
      init(g, { opacity: 0 });
      return { g, eff, wt, eT, wT, y, rid };
    });
    const gLeg = mk("g", {}, GW);
    mk("rect", { x: bx0, y: 922, width: 26, height: 16, rx: 3, fill: purple.base }, gLeg);
    txt(gLeg, GV.effort, bx0 + 36, 930, { size: 15, anchor: "start" });
    const wx = bx0 + 60 + measure(GV.effort, { size: 15 }) + 40;
    mk("rect", { x: wx, y: 922, width: 26, height: 16, rx: 3, fill: "url(#av-hatch)", stroke: th.waiting }, gLeg);
    txt(gLeg, GV.waiting, wx + 36, 930, { size: 15, anchor: "start" });
    init(gLeg, { opacity: 0 });
    const renderG = (r, from, toV, v, reveal = 1) => {
      const e = lerp(from.effort, toV.effort, v), w = lerp(from.waiting, toV.waiting, v);
      const ew = e * gpx * Math.min(1, reveal * 2);
      const ww = w * gpx * clamp01(reveal * 2 - 1);
      r.eff.setAttribute("width", Math.max(0, ew - 2));
      r.wt.setAttribute("x", bx0 + e * gpx);
      r.wt.setAttribute("width", Math.max(0, ww));
      r.eT.setAttribute("x", bx0 + ew / 2);
      r.eT.textContent = ew > 40 ? `${num(Math.round(e * 2) / 2)} ${GV.days}` : "";
      r.wT.setAttribute("x", bx0 + e * gpx + ww / 2);
      r.wT.textContent = ww > 60 ? `${num(Math.round(w))} ${GV.days}` : "";
    };
    const tG1 = tGv + S(3.4);
    to(gRows[0].g, { opacity: 1 }, tG1, S(0.4));
    to(gLeg, { opacity: 1 }, tG1, S(0.4));
    fx(tG1, S(2.6), (v) => renderG(gRows[0], GD.today, GD.today, 0, easeInOut(v)));
    to(qG, { opacity: 1 }, tG1 + S(1.4), S(0.5));
    tickets.forEach((tk, i) => show(tk, tG1 + S(1.6 + i * 0.12), 0.4));
    // AI-assisted: effort shrinks, queue stays
    const tG2 = tG1 + S(3.4);
    to(aiH, { opacity: 1 }, tG2, S(0.6));
    manual.slice(0, 4).forEach((c, i) => to(c.g, { opacity: 0.45 }, tG2 + S(0.4 + i * 0.1), S(0.4)));
    to(gRows[1].g, { opacity: 1 }, tG2 + S(0.8), S(0.4));
    fx(tG2 + S(0.8), S(1.2), (v) => renderG(gRows[1], GD.today, GD.today, 0, easeInOut(v)));
    fx(tG2 + S(2.2), S(1.4), (v) => renderG(gRows[1], GD.today, GD.assisted, easeInOut(v), 1));
    pulse(qG, 1600, 380, 140, 84, purple.base, tG2 + S(3.2), 1.2, 14);
    const tG3c = caption(L.cap.s5a, tG2 + S(2.8), S(3.0));
    // Process redesign: waiting shrinks, controls stay
    const tG3 = tG3c - S(0.2);
    const rdG = mk("g", {}, GW);
    GV.redesignHelps.forEach((s, i) => chip(rdG, s, 1660, 690 + i * 48, { size: 14, h: 34, glyph: "gear", glyphColor: th.heading, textFill: th.heading, stroke: th.heading, fill: "#fff" }));
    // place redesign chips beside queue (right column) – shift group
    init(rdG, { opacity: 0, y: 10 });
    show(rdG, tG3, 0.6);
    tickets.slice(3).forEach((tk, i) => hide(tk, tG3 + S(0.6 + i * 0.12), 0.4));
    to(gRows[2].g, { opacity: 1 }, tG3 + S(0.4), S(0.4));
    fx(tG3 + S(0.4), S(1.0), (v) => renderG(gRows[2], GD.assisted, GD.assisted, 0, easeInOut(v)));
    fx(tG3 + S(1.6), S(1.4), (v) => renderG(gRows[2], GD.assisted, GD.redesign, easeInOut(v), 1));
    const ctrl = mk("g", {}, GW);
    chip(ctrl, GV.controls, 1860, 930, { anchor: "end", size: 14, h: 34, glyph: "shield", glyphColor: purple.ink, textFill: purple.ink, stroke: purple.base, fill: purple.soft, r: 17 });
    hidden(ctrl, { y: 8 });
    show(ctrl, tG3 + S(2.4), 0.6);
    void gate;
    beat("s5.start", S5); beat("s5.today", tG1); beat("s5.ai", tG2); beat("s5.redesign", tG3); beat("s5.cap", tG3 + S(3.0));
    t = caption(L.cap.s5b, tG3 + S(3.0), HOLD("governance"), { key: true });
    dataTag("illustrative", tG1, t);
    hide(GW, t - S(0.6), 0.6);
    eyebrow("governance", S5, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 6 — Infrastructure & platform: the shifting bottleneck
    // ═════════════════════════════════════════════════════════════════════════
    const S6 = t;
    const IF = L.infra, IC = cfg.infra, blue = PC.infra;
    const tIf = dive(E, "infra", S6);
    const FW = world();
    to(FW, { opacity: 1 }, tIf, S(0.7));
    const lineY = 420;
    const src = box(FW, { x: 190, y: lineY, w: 250, h: 130, r: 18, stroke: PC.eng.base, sw: 1.8 });
    const srcTeam = mk("g", {}, src.content);
    [-44, 0, 44].forEach((dx) => person(srcTeam, dx, -14, 0.8, th.ink));
    txt(src.content, IF.source, 0, 28, { size: 13.5, weight: 700, ls: "0.08em" });
    txt(src.content, IF.sourceSub, 0, 48, { size: 12.5, mono: true, fill: th.muted });
    hidden(src.g, { x: -30 });
    show(src.g, tIf + S(0.3), 0.6);
    const stX = [560, 960, 1290, 1560, 1790];
    const stW = [200, 250, 170, 170, 150];
    mk("path", { d: `M 315 ${lineY} H 1715`, stroke: th.line, "stroke-width": 3 }, FW);
    const partG = mk("g", {}, FW);
    const stations = IF.stations.map((s, i) => {
      const last = i === IF.stations.length - 1;
      const b = box(FW, { x: stX[i], y: lineY, w: stW[i], h: 120, r: 16, stroke: last ? th.heading : blue.base, sw: i === 1 ? 2.2 : 1.4, fill: last ? th.heading : "#fff" });
      glyph(b.content, ["gear", "server", "check", "bolt", "flag"][i], 0, -30, last ? "#fff" : blue.ink, 1.1);
      para(b.content, s, 0, 6, stW[i] - 26, { size: 14.5, weight: 600, fill: last ? "#fff" : th.ink, lh: 18 });
      hidden(b.g, { y: 14 });
      show(b.g, tIf + S(0.6 + i * 0.15), 0.5);
      return b;
    });
    const capT = txt(FW, "", stX[1], lineY + 84, { size: 14, mono: true, fill: blue.ink, weight: 600 });
    const inT = txt(FW, "", 190, lineY + 84, { size: 14, mono: true, fill: PC.eng.ink, weight: 600 });
    // infrastructure bands underneath
    const bands = [[IF.app, 640, blue.soft], [IF.core, 708, "#DCE6F7"]].map(([s, y, f]) => {
      const g = mk("g", {}, FW);
      mk("rect", { x: 60, y: y - 26, width: 1800, height: 52, rx: 12, fill: f, stroke: blue.base, "stroke-opacity": 0.4 }, g);
      txt(g, s, 90, y, { size: 14, mono: true, fill: blue.ink, anchor: "start", ls: "0.06em", weight: 600 });
      hidden(g, { y: 12 });
      return g;
    });
    bands.forEach((g, i) => show(g, tIf + S(1.4 + i * 0.2), 0.6));
    stX.forEach((x) => {
      const p = mk("path", { d: `M ${x} ${lineY + 60} V 614`, stroke: blue.base, "stroke-opacity": 0.3, "stroke-width": 1.4, "stroke-dasharray": "3 4" }, FW);
      drawIn(p, tIf + S(1.8), S(0.6));
    });
    // queue simulation
    const D1 = 10, LEV0 = D1 + 2.2, LEVG = 1.25, levers = IC.leverCapacity;
    const DT = LEV0 + levers.length * LEVG + 6;
    const levT = levers.map((_, i) => LEV0 + i * LEVG);
    const capAt = (tt) => { let c = IC.testCapacity; levT.forEach((lt, i) => { if (tt >= lt) c = levers[i]; }); return c; };
    const rateAt = (tt) => (tt < D1 ? lerp(IC.arrivalStart, IC.arrivalEnd, tt / D1) : IC.arrivalEnd);
    const T1 = 1.4, T2 = 2.0;
    const items = [];
    (function simulateQueue() {
      let acc = 0.6, prevD = -1e9;
      for (let tt = 0; tt < DT - 3; tt += 0.01) {
        acc += rateAt(tt) * 0.01;
        while (acc >= 1) { acc -= 1; items.push({ a: tt }); }
      }
      items.forEach((it) => {
        it.at = it.a + T1;
        it.start = Math.max(it.at, prevD);
        it.d = it.start + 1 / capAt(it.start);
        prevD = it.d;
      });
    })();
    const qx = stX[1] - stW[1] / 2 - 18;
    const parts = items.map(() => {
      const r = mk("rect", { x: -8, y: -8, width: 16, height: 16, rx: 4, fill: PC.eng.base, opacity: 0 }, partG);
      return r;
    });
    const qCountG = mk("g", {}, FW);
    const qN = txt(qCountG, "0", 690, lineY - 92, { size: 40, weight: 800, fill: th.negative, anchor: "end" });
    txt(qCountG, IF.queue, 690, lineY - 58, { size: 14, mono: true, fill: th.muted, anchor: "end" });
    init(qCountG, { opacity: 0 });
    const tSim = tIf + S(2.6);
    function renderSim(tt) {
      let waiting = 0;
      items.forEach((it, i) => {
        const p = parts[i];
        let x, y = lineY, op = 1;
        if (tt < it.a) { p.setAttribute("opacity", 0); return; }
        if (tt < it.at) { x = lerp(315, qx, (tt - it.a) / T1); }
        else if (tt < it.start) {
          const slot = Math.min(waiting++, 59);
          x = qx - (slot % 6) * 22;
          y = lineY - Math.floor(slot / 6) * 22;
        } else if (tt < it.d) { x = stX[1] + ((i % 3) - 1) * 20; y = lineY + 42; }
        else if (tt < it.d + T2) { x = lerp(stX[1] + stW[1] / 2, 1715, (tt - it.d) / T2); }
        else { op = 0; x = 1715; }
        p.setAttribute("opacity", op);
        p.setAttribute("transform", `translate(${x} ${y})`);
        p.setAttribute("fill", tt >= it.at && tt < it.start ? (waiting > 12 ? th.negative : PC.eng.base) : PC.eng.base);
      });
      qN.textContent = String(waiting);
      inT.textContent = `${IF.rateIn} ${num(Math.round(rateAt(Math.max(0, tt)) * 10) / 10)}${IF.perSec}`;
      capT.textContent = `${IF.capacity} ${num(capAt(Math.max(0, tt)))}${IF.perSec}`;
    }
    fx(tSim, S(DT), (v) => renderSim(v * DT));
    to(qCountG, { opacity: 1 }, tSim + S(3), S(0.5));
    const bott = mk("g", {}, FW);
    chip(bott, IF.bottleneck, stX[1], 160, { size: 13, h: 30, mono: true, textFill: th.negative, stroke: th.negative, fill: "#FFF5F4", ls: "0.1em", r: 15 });
    hidden(bott, { y: 8 });
    show(bott, tSim + S(D1 * 0.55), 0.5);
    const brute = mk("g", {}, FW);
    chip(brute, IF.brute, stX[1], lineY + 140, { size: 14, h: 32, glyph: "alert", glyphColor: th.negative, textFill: th.ink, stroke: th.line, fill: "#fff", r: 16 });
    hidden(brute, { y: 8 });
    show(brute, tSim + S(D1 * 0.75), 0.5);
    caption(L.cap.s6a, tSim + S(D1 * 0.6), S(4.2));
    // levers
    const levWs = IF.levers.map((s) => measure(s, { size: 14.5, weight: 600 }) + 56);
    const levPos = flow(levWs, 60, 812, 1800, 54, 14);
    // center each row
    const rowsL = {};
    levPos.forEach((p, i) => { (rowsL[p.y] = rowsL[p.y] || []).push(i); });
    Object.values(rowsL).forEach((idx) => {
      const right = levPos[idx[idx.length - 1]].x + levWs[idx[idx.length - 1]] / 2;
      const shift = (1860 - right) / 2;
      idx.forEach((i) => (levPos[i].x += shift));
    });
    IF.levers.forEach((s, i) => {
      const c = chip(FW, s, levPos[i].x, levPos[i].y, { size: 14.5, h: 40, weight: 600, glyph: "tick", glyphColor: th.positive, textFill: th.heading, stroke: th.heading, fill: "#fff", r: 20 });
      hidden(c.g, { y: 10 });
      const at = tSim + S(levT[i]);
      show(c.g, at - S(0.3), 0.5);
      pulse(FW, stX[1], lineY, stW[1], 120, th.positive, at, 0.9, 16);
    });
    hide(brute, tSim + S(LEV0 + 3), 0.4);
    hide(bott, tSim + S(LEV0 + levers.length * LEVG), 0.4);
    beat("s6.start", S6); beat("s6.sim", tSim); beat("s6.levers", tSim + S(LEV0)); beat("s6.cap", tSim + S(LEV0 + levers.length * LEVG + 0.5));
    t = caption(L.cap.s6b, tSim + S(LEV0 + levers.length * LEVG + 0.5), Math.max(HOLD("infra"), S(5)), { key: true });
    t = Math.max(t, tSim + S(DT));
    dataTag("illustrative", tSim, t);
    hide(FW, t - S(0.6), 0.6);
    eyebrow("infra", S6, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  COMPONENT — radial business reach around an unchanged IT team
    // ═════════════════════════════════════════════════════════════════════════
    const RC = cfg.reach;
    const LAYER_R = [96, 136, 176, 216, 256];
    const TEAM_R = 58, INNER_R = 66;
    const arcPath = (cx, cy, r0, r1, a0, a1) => {
      const p = (r, a) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
      const large = a1 - a0 > Math.PI ? 1 : 0;
      return `M ${p(r0, a0)} L ${p(r1, a0)} A ${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
    };
    const outerR = (layers) => LAYER_R[layers - 1] + 26;
    function radial(parent, cx, cy, maxLayers, o = {}) {
      const g = mk("g", {}, parent);
      const sectors = RC.sectors.map((sid, si) => {
        const a0 = ((-90 + si * 90 + 1.2) * Math.PI) / 180, a1 = ((-90 + (si + 1) * 90 - 1.2) * Math.PI) / 180;
        const col = RC.sectorColors[si];
        const path = mk("path", { fill: col, "fill-opacity": 0.1, stroke: col, "stroke-opacity": 0.55, "stroke-width": 1.4 }, g);
        const mid = (a0 + a1) / 2;
        const lbl = txt(g, L.twoDims.sectors[sid], 0, 0, { size: 15, weight: 700, fill: col, anchor: Math.cos(mid) > 0 ? "start" : "end" });
        tip(path, L.twoDims.sectors[sid]);
        return { sid, si, a0, a1, mid, path, lbl, col };
      });
      const pics = [];
      for (let layer = 0; layer < maxLayers; layer++) {
        sectors.forEach((sec) => {
          const n = (o.counts || RC.expanded)[layer] || 0;
          for (let j = 0; j < n; j++) {
            const a = sec.a0 + ((j + 0.5) / n) * (sec.a1 - sec.a0);
            const x = cx + LAYER_R[layer] * Math.cos(a), y = cy + LAYER_R[layer] * Math.sin(a);
            const pg = mk("g", { transform: `translate(${x} ${y})` }, g);
            const inner = mk("g", {}, pg);
            mk("circle", { r: 15, fill: "#fff", stroke: sec.col, "stroke-width": 1.3 }, inner);
            glyph(inner, ["user", "chart", "list", "plus"][sec.si], 0, 0, sec.col, 0.75, { sw: 2 });
            pics.push({ g: inner, layer, sector: sec.si });
          }
        });
      }
      // team: identical everywhere, never scaled
      const team = mk("g", { transform: `translate(${cx} ${cy})` }, g);
      mk("circle", { r: TEAM_R, fill: "#fff", stroke: th.heading, "stroke-width": 2.2 }, team);
      [[-20, -14], [20, -14], [-30, 14], [0, 14], [30, 14]].forEach(([x, y]) => person(team, x, y, 0.62, th.heading));
      txt(team, L.twoDims.team, 0, 43, { size: 9.5, mono: true, fill: th.heading, ls: "0.16em", weight: 600 });
      function setR(R) {
        sectors.forEach((sec) => {
          sec.path.setAttribute("d", arcPath(cx, cy, INNER_R, R, sec.a0, sec.a1));
          const lr = R + 26;
          sec.lbl.setAttribute("x", cx + lr * Math.cos(sec.mid) * 1.02);
          sec.lbl.setAttribute("y", cy + lr * Math.sin(sec.mid));
        });
      }
      return { g, sectors, pics, team, setR, cx, cy };
    }

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 7 — The Two Dimensions of AI Value (climax)
    // ═════════════════════════════════════════════════════════════════════════
    const S7 = t;
    const TD = L.twoDims;
    const DW = world();
    to(DW, { opacity: 1 }, S7, S(0.6));
    const title7 = txt(DW, TD.title, W / 2, 104, { size: 46, weight: 700, fill: th.heading, ls: "-0.01em" });
    const sub7 = txt(DW, TD.subtitle, W / 2, 152, { size: 22, fill: th.muted, weight: 500 });
    hidden(title7, { y: 10 });
    hidden(sub7, { y: 8 });
    show(title7, S7 + S(0.3), 0.8);
    show(sub7, S7 + S(0.7), 0.8);
    const colX = [500, 1420], barW = 800, barY = 288, barH = 50;
    const dAI = phaseDays(TL.aiEnabled);
    const tDays = totalDays(TL.today), aDays = totalDays(TL.aiEnabled);
    const px7 = barW / tDays;
    const savedDays = Math.round((tDays - aDays) * 2) / 2;
    const heads = [TD.today, TD.ai].map((s, i) => {
      const h_ = txt(DW, s, colX[i], 212, { size: 17, mono: true, weight: 700, fill: i ? th.heading : th.ink, ls: "0.24em" });
      hidden(h_, { y: 6 });
      show(h_, S7 + S(1.0 + i * 0.2), 0.5);
      return h_;
    });
    void heads;
    const secU = txt(DW, TD.upper, W / 2, 212, { size: 11.5, mono: true, fill: th.faint, ls: "0.2em" });
    init(secU, { opacity: 0 });
    to(secU, { opacity: 1 }, S7 + S(1.2), S(0.5));
    const bars7 = [0, 1].map((i) => {
      const x0 = colX[i] - barW / 2;
      const g = mk("g", {}, DW);
      init(g, { opacity: 0 });
      // dashed footprint of the original 18 days (AI-enabled only)
      let ghost = null, ghostT = null;
      if (i === 1) {
        ghost = mk("rect", { y: barY - barH / 2, height: barH, rx: 6, fill: "#F6F8F7", stroke: "#AEB7B3", "stroke-width": 1.6, "stroke-dasharray": "6 5" }, g);
        ghostT = txt(g, fill(TD.saved, { n: num(savedDays) }), 0, barY, { size: 17, weight: 700, fill: th.muted });
        init(ghost, { opacity: 0 });
        init(ghostT, { opacity: 0 });
      }
      const row = ganttRow(g, x0, barY, px7, barH, i ? TL.aiEnabled : TL.today, "phase");
      // markers
      const mkr = (x, label, anchor) => {
        const mg = mk("g", {}, g);
        mk("line", { x1: 0, y1: barY - barH / 2 - 10, x2: 0, y2: barY + barH / 2 + 10, stroke: th.ink, "stroke-width": 2 }, mg);
        const tt = txt(mg, label, anchor === "start" ? -2 : 0, barY + barH / 2 + 28, { size: 14.5, weight: 600, anchor });
        mg.setAttribute("transform", `translate(${x} 0)`);
        return { mg, tt };
      };
      mkr(x0, TD.demand, "start");
      const prod = mkr(x0 + barW, TD.production, "middle");
      const big = txt(g, String(tDays), colX[i] - 12, 392, { size: 40, weight: 800, fill: i ? th.heading : th.ink, anchor: "end" });
      txt(g, TD.elapsed, colX[i] - 2, 396, { size: 16, fill: th.muted, anchor: "start" });
      const eff = txt(g, `${TD.effort}: ${num(humanDays(TL.today))} ${TD.personDays}`, colX[i], 432, { size: 14, mono: true, fill: th.muted });
      return { g, row, prod, big, eff, ghost, ghostT, x0 };
    });
    const tB7 = S7 + S(1.6);
    bars7.forEach((b, i) => {
      to(b.g, { opacity: 1 }, tB7 + S(i * 0.3), S(0.4));
      fx(tB7 + S(i * 0.3), S(1.6), (v) => b.row.render(dToday, dToday, 0, easeInOut(v)));
    });
    const leg7 = mk("g", {}, DW);
    const legItems = TL.phases.map((p) => ({ p, w: measure(L.phases[p], { size: 13.5 }) + 44 }));
    let lgx = W / 2 - sum(legItems.map((l) => l.w)) / 2;
    legItems.forEach(({ p, w }) => {
      mk("rect", { x: lgx, y: 466, width: 20, height: 14, rx: 3, fill: p === "wait" ? "url(#av-hatch)" : th.phases[p] }, leg7);
      txt(leg7, L.phases[p], lgx + 28, 473, { size: 13.5, anchor: "start", fill: th.ink });
      lgx += w;
    });
    init(leg7, { opacity: 0 });
    to(leg7, { opacity: 1 }, tB7 + S(1.2), S(0.5));
    const note7 = txt(DW, TD.note, W / 2, 503, { size: 13, fill: th.muted, italic: true });
    init(note7, { opacity: 0 });
    // lower section: radial reach
    const secL = txt(DW, TD.lower, W / 2, 536, { size: 11.5, mono: true, fill: th.faint, ls: "0.2em" });
    init(secL, { opacity: 0 });
    const radY = 742;
    const rTodayR = outerR(RC.today.length), rExpR = outerR(RC.expanded.length);
    const rads = [0, 1].map((i) => {
      const rd = radial(DW, colX[i], radY, i ? RC.expanded.length : RC.today.length, { counts: i ? RC.expanded : RC.today });
      init(rd.g, { opacity: 0 });
      rd.setR(rTodayR);
      rd.pics.forEach((p) => { if (p.layer > 0) hidden(p.g, { scale: 0.2 }); });
      return rd;
    });
    const tR = tB7 + S(2.2);
    to(secL, { opacity: 1 }, tR, S(0.5));
    rads.forEach((rd, i) => to(rd.g, { opacity: 1 }, tR + S(i * 0.25), S(0.6)));
    const reachLbl = [TD.current, TD.expanded].map((s, i) => {
      const tt = txt(DW, s, colX[i], 982, { size: 18, weight: 700, fill: i ? th.heading : th.ink });
      init(tt, { opacity: 0 });
      return tt;
    });
    to(reachLbl[0], { opacity: 1 }, tR + S(0.6), S(0.5));
    const levG = mk("g", {}, DW);
    const levP = mk("path", { d: `M ${colX[0] + rTodayR + 70} ${radY} H ${colX[1] - rExpR - 60}`, fill: "none", stroke: th.heading, "stroke-width": 1.6, "stroke-dasharray": "6 5" }, levG);
    arrowHead(levG, colX[1] - rExpR - 58, radY, 0, th.heading, 9);
    txt(levG, TD.leverage, (colX[0] + rTodayR + colX[1] - rExpR) / 2 + 5, radY - 22, { size: 15, weight: 600, fill: th.heading, italic: true });
    txt(levG, TD.same, (colX[0] + rTodayR + colX[1] - rExpR) / 2 + 5, radY + 24, { size: 12, mono: true, fill: th.muted });
    void levP;
    init(levG, { opacity: 0 });
    const arrowLbl = txt(DW, "→", W / 2, 982, { size: 22, weight: 700, fill: th.heading });
    init(arrowLbl, { opacity: 0 });
    // the simultaneous transformation: time contracts, reach expands
    const tX = tR + S(1.8);
    const CT = S(3.2);
    const B1 = bars7[1];
    fx(tX, CT, (v) => {
      const e = easeInOut(v);
      const x = B1.row.render(dToday, dAI, e, 1);
      B1.prod.mg.setAttribute("transform", `translate(${x} 0)`);
      B1.big.textContent = num(Math.round(lerp(tDays, aDays, e)));
      B1.ghost.setAttribute("x", x + 3);
      B1.ghost.setAttribute("width", Math.max(0, B1.x0 + barW - x - 3));
      B1.ghostT.setAttribute("x", (x + B1.x0 + barW) / 2);
      B1.ghostT.textContent = (B1.x0 + barW - x) > 120 ? fill(TD.saved, { n: num(savedDays) }) : "";
      B1.eff.textContent = `${TD.effort}: ${num(Math.round(lerp(humanDays(TL.today), humanDays(TL.aiEnabled), e) * 2) / 2)} ${TD.personDays}`;
    });
    to(B1.ghost, { opacity: 1 }, tX + S(0.4), S(0.8));
    to(B1.ghostT, { opacity: 1 }, tX + CT * 0.7, S(0.6));
    fx(tX, CT, (v) => rads[1].setR(lerp(rTodayR, rExpR, easeInOut(v))));
    rads[1].pics.forEach((p, i) => {
      if (p.layer === 0) return;
      show(p.g, tX + CT * (p.layer === 1 ? 0.35 : 0.65) + S((i % 20) * 0.03), 0.45, "back.out(2)");
    });
    to(levG, { opacity: 1 }, tX + S(0.5), S(0.8));
    to(reachLbl[1], { opacity: 1 }, tX + CT, S(0.6));
    to(arrowLbl, { opacity: 1 }, tX + CT, S(0.6));
    to(note7, { opacity: 1 }, tX + CT + S(0.6), S(0.6));
    const tFin7 = tX + CT + S(2.2);
    hide(reachLbl[0], tFin7 - S(0.2), 0.4);
    hide(reachLbl[1], tFin7 - S(0.2), 0.4);
    hide(arrowLbl, tFin7 - S(0.2), 0.4);
    beat("s7.start", S7); beat("s7.bars", tB7); beat("s7.contract", tX); beat("s7.final", tFin7);
    t = caption(TD.final, tFin7 + S(0.2), HOLD("twoDims"), { key: true, size: 32, sub: TD.finalSub, y: 1002 });
    dataTag("illustrative", tB7, t);
    hide(DW, t - S(0.6), 0.6);
    eyebrow("twoDims", S7, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 8 — From AI enablement to value realization
    // ═════════════════════════════════════════════════════════════════════════
    const S8 = t;
    const LV = L.levels;
    const VW = world();
    to(VW, { opacity: 1 }, S8, S(0.6));
    const lvColors = [th.ai, PC.infra.base, th.positive];
    const lvX = [360, 960, 1560], lvTop = [330, 280, 230], lvW = 480;
    const lvCards = LV.items.map((it, i) => {
      const h_ = 870 - lvTop[i];
      const b = box(VW, { x: lvX[i], y: lvTop[i] + h_ / 2, w: lvW, h: h_, r: 20 });
      const c = b.content, top = -h_ / 2;
      mk("rect", { x: -lvW / 2 + 18, y: top, width: lvW - 36, height: 6, rx: 3, fill: lvColors[i] }, c);
      txt(c, `${LV.level} ${i + 1}`, -lvW / 2 + 32, top + 46, { size: 13, mono: true, fill: lvColors[i], anchor: "start", ls: "0.2em", weight: 700 });
      chip(c, LV.tags[i], lvW / 2 - 24, top + 46, { anchor: "end", size: 11.5, h: 24, mono: true, textFill: lvColors[i], stroke: lvColors[i], r: 12, ls: "0.12em", weight: 600 });
      txt(c, it.title, -lvW / 2 + 32, top + 92, { size: 30, weight: 700, fill: th.heading, anchor: "start" });
      para(c, it.q, -lvW / 2 + 32, top + 134, lvW - 64, { size: 17, fill: th.muted, italic: true, anchor: "start", lh: 22 });
      const list = it.list.map((s, j) => {
        const lg = mk("g", {}, c);
        glyph(lg, "tick", -lvW / 2 + 42, top + 200 + j * 40, lvColors[i], 0.9);
        txt(lg, s, -lvW / 2 + 64, top + 200 + j * 40, { size: 18, anchor: "start" });
        hidden(lg, { x: -8 });
        return lg;
      });
      hidden(b.g, { y: 20 });
      return { b, list, h: h_ };
    });
    const gaps = [LV.gap1, LV.gap2];
    const tLv = S8 + S(0.5);
    lvCards.forEach((cd, i) => {
      const at = tLv + S(i * 3.2);
      show(cd.b.g, at, 0.7);
      cd.list.forEach((lg, j) => show(lg, at + S(0.5 + j * 0.14), 0.4));
      if (i < 2) {
        const y = lvTop[i + 1] + 200;
        const x1 = lvX[i] + lvW / 2 + 8, x2 = lvX[i + 1] - lvW / 2 - 8;
        const ag = mk("g", {}, VW);
        const p = mk("path", { d: `M ${x1} ${y} H ${x2 - 4}`, fill: "none", stroke: th.ink, "stroke-width": 2, "stroke-dasharray": "6 5" }, ag);
        arrowHead(ag, x2, y, 0, th.ink, 9);
        mk("circle", { cx: (x1 + x2) / 2, cy: y, r: 15, fill: "#fff", stroke: th.negative, "stroke-width": 1.8 }, ag);
        txt(ag, "≠", (x1 + x2) / 2, y + 1, { size: 20, weight: 700, fill: th.negative });
        init(ag, { opacity: 0 });
        to(ag, { opacity: 1 }, at + S(2.0), S(0.4));
        drawIn(p, at + S(2.0), S(0.6));
        const gp = mk("g", {}, VW);
        chip(gp, gaps[i], (x1 + x2) / 2, lvTop[i + 1] - 50, { size: 14, h: 32, mono: true, textFill: th.negative, stroke: th.negative, fill: "#FFF5F4", r: 16 });
        hidden(gp, { y: 8 });
        show(gp, at + S(2.3), 0.5);
      }
    });
    beat("s8.l1", tLv); beat("s8.l2", tLv + S(3.2)); beat("s8.l3", tLv + S(6.4)); beat("s8.cap", tLv + S(9.8));
    t = caption(L.cap.s8, tLv + S(3 * 3.2 + 0.2), HOLD("levels"), { key: true });
    hide(VW, t - S(0.6), 0.6);
    eyebrow("levels", S8, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 9 — Measuring transformation maturity
    // ═════════════════════════════════════════════════════════════════════════
    const S9 = t;
    const MT = L.maturity;
    const MW = world();
    to(MW, { opacity: 1 }, S9, S(0.6));
    const q9 = txt(MW, MT.question, W / 2, 128, { size: 32, weight: 700, fill: th.heading });
    hidden(q9, { y: 10 });
    show(q9, S9 + S(0.3), 0.8);
    const kindC = { leading: "#0E9384", operational: "#0B4A3A", business: "#B7791F", guardrail: "#B42318" };
    const kindG = { leading: "flag", operational: "pulse", business: "chart", guardrail: "shield" };
    const mCols = [270, 730, 1190, 1650], mW = 430, mH = 290;
    const mRows = [205 + mH / 2, 205 + mH + 22 + mH / 2];
    const dimCards = cfg.maturity.map((dm, i) => {
      const x = mCols[i % 4], y = mRows[Math.floor(i / 4)];
      const b = box(MW, { x, y, w: mW, h: mH, r: 16 });
      const c = b.content, top = -mH / 2, kc = kindC[dm.kind];
      mk("rect", { x: -mW / 2 + 16, y: top, width: mW - 32, height: 5, rx: 2.5, fill: kc }, c);
      para(c, MT.dims[dm.id], -mW / 2 + 24, top + 38, mW - 80, { size: 20, weight: 700, anchor: "start", lh: 22 });
      glyph(c, kindG[dm.kind], mW / 2 - 30, top + 38, kc, 1);
      txt(c, MT.kinds[dm.kind].toUpperCase(), -mW / 2 + 24, top + (wrap(MT.dims[dm.id], mW - 80, { size: 20, weight: 700 }).length > 1 ? 88 : 68), { size: 11, mono: true, fill: kc, anchor: "start", ls: "0.12em", weight: 600 });
      const startY = top + (wrap(MT.dims[dm.id], mW - 80, { size: 20, weight: 700 }).length > 1 ? 122 : 104);
      const rowsM = dm.metrics.map((mid, j) => {
        const rg = mk("g", {}, c);
        const y_ = startY + j * 30;
        txt(rg, MT.metrics[mid], -mW / 2 + 24, y_, { size: 15, anchor: "start" });
        const val = cfg.metricValues && cfg.metricValues[mid];
        const vs = val && val.value != null ? String(val.value) : "—";
        mk("rect", { x: mW / 2 - 78, y: y_ - 11, width: 56, height: 22, rx: 5, fill: val ? "#fff" : th.bgSoft, stroke: th.line, "stroke-dasharray": val ? null : "3 3" }, rg);
        txt(rg, vs, mW / 2 - 50, y_, { size: 12, mono: true, fill: val ? th.ink : th.faint });
        tip(rg, `${MT.metrics[mid]} · ${val ? vs : MT.tbm}`);
        hidden(rg, { x: -6 });
        return rg;
      });
      hidden(b.g, { y: 16 });
      return { b, rowsM };
    });
    // legend card (8th slot)
    const lgB = box(MW, { x: mCols[3], y: mRows[1], w: mW, h: mH, r: 16, fill: th.bgSoft, flat: true, dash: "5 4" });
    txt(lgB.content, MT.legendTitle, -mW / 2 + 24, -mH / 2 + 36, { size: 12.5, mono: true, fill: th.heading, anchor: "start", ls: "0.16em", weight: 700 });
    ["leading", "operational", "business", "guardrail"].forEach((kd, j) => {
      glyph(lgB.content, kindG[kd], -mW / 2 + 36, -mH / 2 + 74 + j * 32, kindC[kd], 0.9);
      txt(lgB.content, MT.kinds[kd], -mW / 2 + 60, -mH / 2 + 74 + j * 32, { size: 16, anchor: "start", fill: kindC[kd], weight: 600 });
    });
    mk("rect", { x: -mW / 2 + 24, y: -mH / 2 + 206, width: 26, height: 18, rx: 4, fill: "#fff", stroke: th.line, "stroke-dasharray": "3 3" }, lgB.content);
    txt(lgB.content, "— " + MT.tbm, -mW / 2 + 60, -mH / 2 + 215, { size: 14, anchor: "start", fill: th.muted });
    para(lgB.content, MT.noScore, -mW / 2 + 24, -mH / 2 + 248, mW - 48, { size: 14, anchor: "start", fill: th.negative, weight: 600, lh: 18 });
    hidden(lgB.g, { y: 16 });
    const tM = S9 + S(1.2);
    const kOrder = ["operational", "guardrail", "leading", "business"];
    let mi = 0;
    kOrder.forEach((kd) => cfg.maturity.forEach((dm, i) => {
      if (dm.kind !== kd) return;
      const at = tM + S(mi++ * 0.55);
      show(dimCards[i].b.g, at, 0.6);
      dimCards[i].rowsM.forEach((rg, j) => show(rg, at + S(0.3 + j * 0.08), 0.35));
    }));
    show(lgB.g, tM + S(mi * 0.55), 0.6);
    // Prime strip
    const prG = mk("g", {}, MW);
    mk("rect", { x: 60, y: 838, width: 1800, height: 64, rx: 14, fill: "#fff", stroke: PC.infra.base, "stroke-opacity": 0.5, filter: "url(#av-shadow)" }, prG);
    txt(prG, MT.prime, 88, 870, { size: 12.5, mono: true, fill: PC.infra.ink, anchor: "start", ls: "0.1em", weight: 700 });
    let prx = 88 + measure(MT.prime, { size: 12.5, mono: true, ls: "0.1em", weight: 700 }) + 30;
    MT.primeAreas.forEach((s) => {
      const c = chip(prG, s, prx, 870, { anchor: "start", size: 14.5, h: 34, stroke: PC.infra.base, fill: PC.infra.soft, glyph: "stack", glyphColor: PC.infra.ink });
      prx += c.w + 12;
    });
    hidden(prG, { y: 10 });
    show(prG, tM + S(mi * 0.55 + 1.0), 0.6);
    beat("s9.start", S9); beat("s9.cards", tM); beat("s9.prime", tM + S(mi * 0.55 + 1.0)); beat("s9.cap", tM + S(mi * 0.55 + 2.0));
    t = caption(L.cap.s9, tM + S(mi * 0.55 + 2.0), HOLD("maturity"), { key: true, y: 1012 });
    dataTag("template", tM, t);
    hide(MW, t - S(0.6), 0.6);
    eyebrow("maturity", S9, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  COMPONENT — cross-team performance matrix
    // ═════════════════════════════════════════════════════════════════════════
    const MX = cfg.matrix, TM = L.matrix;
    const PX = { x0: 560, x1: 1440, y0: 180, y1: 880 };
    const sx = (v) => PX.x0 + ((v - MX.xRange[0]) / (MX.xRange[1] - MX.xRange[0])) * (PX.x1 - PX.x0);
    const sy = (v) => PX.y1 - ((v - MX.yRange[0]) / (MX.yRange[1] - MX.yRange[0])) * (PX.y1 - PX.y0);
    const teamEls = {};
    const regTeam = (id, el) => { (teamEls[id] = teamEls[id] || []).push(el); };
    function matrixPlot(parent) {
      const g = mk("g", {}, parent);
      const qx_ = sx(MX.xThreshold), qy_ = sy(MX.yThreshold);
      const quads = [
        ["tl", PX.x0, PX.y0, qx_, qy_, "#EEF4FC"], ["tr", qx_, PX.y0, PX.x1, qy_, "#E6F3EF"],
        ["bl", PX.x0, qy_, qx_, PX.y1, "#F6F7F6"], ["br", qx_, qy_, PX.x1, PX.y1, "#FBF4E6"],
      ];
      quads.forEach(([id, x0, y0, x1, y1, f]) => {
        mk("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: f }, g);
        const left = id[1] === "l";
        txt(g, TM.quadrants[id].toUpperCase(), left ? x0 + 16 : x1 - 16, id[0] === "t" ? y0 + 24 : y1 - 22, { size: 13, mono: true, weight: 700, fill: th.muted, anchor: left ? "start" : "end", ls: "0.12em" });
      });
      // grid + ticks
      for (let v = MX.xRange[0]; v <= MX.xRange[1]; v += 10) {
        mk("line", { x1: sx(v), y1: PX.y0, x2: sx(v), y2: PX.y1, stroke: "#fff", "stroke-width": 1.2 }, g);
        txt(g, `${v}%`, sx(v), PX.y1 + 20, { size: 12.5, mono: true, fill: th.muted });
      }
      for (let v = MX.yRange[0]; v <= MX.yRange[1]; v += 10) {
        mk("line", { x1: PX.x0, y1: sy(v), x2: PX.x1, y2: sy(v), stroke: "#fff", "stroke-width": 1.2 }, g);
        txt(g, `${v}%`, PX.x0 - 12, sy(v), { size: 12.5, mono: true, fill: th.muted, anchor: "end" });
      }
      mk("line", { x1: sx(0), y1: PX.y0, x2: sx(0), y2: PX.y1, stroke: th.ink, "stroke-width": 1.6 }, g);
      mk("line", { x1: PX.x0, y1: sy(0), x2: PX.x1, y2: sy(0), stroke: th.ink, "stroke-width": 1.6 }, g);
      mk("line", { x1: qx_, y1: PX.y0, x2: qx_, y2: PX.y1, stroke: th.faint, "stroke-width": 1.4, "stroke-dasharray": "6 5" }, g);
      mk("line", { x1: PX.x0, y1: qy_, x2: PX.x1, y2: qy_, stroke: th.faint, "stroke-width": 1.4, "stroke-dasharray": "6 5" }, g);
      txt(g, TM.x, (PX.x0 + PX.x1) / 2, PX.y1 + 52, { size: 16, weight: 700, fill: th.heading });
      const yl = mk("g", { transform: `translate(${PX.x0 - 70} ${(PX.y0 + PX.y1) / 2}) rotate(-90)` }, g);
      txt(yl, TM.y, 0, 0, { size: 16, weight: 700, fill: th.heading });
      return g;
    }

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 10 — Cross-team AI value map
    // ═════════════════════════════════════════════════════════════════════════
    const S10 = t;
    const XW = world();
    to(XW, { opacity: 1 }, S10, S(0.6));
    const teams = cfg.teams;
    // A: one "two dimensions" card per team
    const cardX = [270, 730, 1190, 1650];
    const tcards = teams.map((tm, i) => {
      const col = th.teams[tm.id];
      const b = box(XW, { x: cardX[i], y: 520, w: 420, h: 420, r: 18 });
      const c = b.content;
      mk("rect", { x: -192, y: -210, width: 384, height: 6, rx: 3, fill: col }, c);
      txt(c, L.teams[tm.id], 0, -168, { size: 24, weight: 700, fill: th.heading });
      // mini timeline
      const mw = 320;
      mk("rect", { x: -mw / 2, y: -118, width: mw, height: 26, rx: 5, fill: "#F6F8F7", stroke: "#AEB7B3", "stroke-dasharray": "5 4" }, c);
      const mb = mk("rect", { x: -mw / 2, y: -118, width: mw, height: 26, rx: 5, fill: col }, c);
      txt(c, `−${tm.leadTime}% ${TM.lead}`, 0, -66, { size: 16, weight: 700, fill: th.ink });
      // mini radial
      const ring = mk("circle", { cx: 0, cy: 70, r: 50, fill: col, "fill-opacity": 0.12, stroke: col, "stroke-width": 1.4 }, c);
      mk("circle", { cx: 0, cy: 70, r: 26, fill: "#fff", stroke: th.heading, "stroke-width": 2 }, c);
      person(c, 0, 70, 0.6, th.heading);
      txt(c, `+${tm.productivity}% ${TM.prod}`, 0, 178, { size: 16, weight: 700, fill: th.ink });
      hidden(b.g, { y: 16 });
      regTeam(tm.id, b.outer);
      tip(b.outer, `${L.teams[tm.id]} · +${tm.productivity}% ${TM.prod} · −${tm.leadTime}% ${TM.lead} (${L.dataTag[tm.type] || tm.type})`);
      return { b, mb, ring, mw, tm };
    });
    const tX10 = S10 + S(0.5);
    tcards.forEach((cd, i) => {
      show(cd.b.g, tX10 + S(i * 0.25), 0.6);
      const at = tX10 + S(1.0 + i * 0.25);
      fx(at, S(1.4), (v) => {
        const e = easeInOut(v);
        cd.mb.setAttribute("width", cd.mw * (1 - (e * cd.tm.leadTime) / 100));
        cd.ring.setAttribute("r", lerp(40, 40 * (1 + cd.tm.productivity / 100) * 0.95, e));
      });
    });
    // B: cards collapse into markers on the matrix
    const tMorph = tX10 + S(4.4);
    const plot = matrixPlot(XW);
    init(plot, { opacity: 0 });
    to(plot, { opacity: 1 }, tMorph + S(0.5), S(0.8));
    const marks = {};
    teams.forEach((tm, i) => {
      const cd = tcards[i];
      to(cd.b.g, { opacity: 0, scale: 0.2 }, tMorph + S(i * 0.1), S(0.7), "power2.in");
      const col = th.teams[tm.id];
      const mg = mk("g", {}, XW);
      const inner = mk("g", {}, mg);
      mk("circle", { r: 15, fill: col, stroke: "#fff", "stroke-width": 3 }, inner);
      const lab = txt(inner, L.teams[tm.id], 22, -2, { size: 16, weight: 700, anchor: "start", fill: th.ink });
      const vals = txt(inner, `+${tm.productivity}% · −${tm.leadTime}%`, 22, 17, { size: 12, mono: true, anchor: "start", fill: th.muted });
      void lab; void vals;
      mg.style.opacity = 0;
      regTeam(tm.id, mg);
      tip(mg, `${L.teams[tm.id]} · +${tm.productivity}% ${TM.prod} · −${tm.leadTime}% ${TM.lead}`);
      const from = { x: cardX[i], y: 520 }, dest = { x: sx(tm.productivity), y: sy(tm.leadTime) };
      fx(tMorph + S(0.5 + i * 0.2), S(1.6), (v) => {
        if (v <= 0) { mg.style.opacity = 0; return; }
        const e = easeInOut(v);
        mg.style.opacity = Math.min(1, v * 4);
        mg.setAttribute("transform", `translate(${lerp(from.x, dest.x, e)} ${lerp(from.y, dest.y, e) - Math.sin(e * Math.PI) * 60})`);
      });
      marks[tm.id] = { mg, dest };
    });
    // notes
    const notesG = mk("g", {}, XW);
    TM.notes.forEach((s, i) => {
      glyph(notesG, "tick", 1520, 250 + i * 46, th.positive, 0.9);
      txt(notesG, s, 1544, 250 + i * 46, { size: 16, anchor: "start" });
    });
    hidden(notesG, { x: 12 });
    show(notesG, tMorph + S(2.4), 0.6);
    // highlight one constrained team (highest productivity / lowest lead-time gain)
    const constrained = teams.slice().sort((a, b) => (b.productivity - b.leadTime) - (a.productivity - a.leadTime))[0];
    const cm = marks[constrained.id];
    const cb = mk("g", {}, XW);
    const cbx = cm.dest.x, cby = cm.dest.y + 70;
    mk("path", { d: `M ${cbx} ${cm.dest.y + 18} V ${cby - 18}`, stroke: th.ink, "stroke-width": 1.2, "stroke-dasharray": "3 3" }, cb);
    const lines = wrap(TM.constraint, 330, { size: 14 });
    const bw = 360, bh = lines.length * 19 + 20;
    mk("rect", { x: cbx - bw + 40, y: cby - 16, width: bw, height: bh, rx: 10, fill: "#fff", stroke: th.line, filter: "url(#av-shadow)" }, cb);
    lines.forEach((l, i) => txt(cb, l, cbx - bw + 58, cby - 6 + 10 + i * 19, { size: 14, anchor: "start", fill: th.ink }));
    hidden(cb, { y: 8 });
    regTeam(constrained.id, cb);
    const tCons = tMorph + S(3.0);
    show(cb, tCons, 0.6);
    beat("s10.cards", tX10); beat("s10.morph", tMorph); beat("s10.cons", tCons);
    const c10a = caption(L.cap.s10a, tCons + S(0.2), S(3.4));
    hide(cb, c10a - S(0.4), 0.4);
    t = caption(L.cap.s10b, c10a, HOLD("matrix"), { key: true });
    dataTag("illustrative", tX10, t);
    eyebrow("matrix", S10, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 11 — The 2027 transformation journey (same matrix)
    // ═════════════════════════════════════════════════════════════════════════
    const S11 = t;
    const JY = L.journey;
    hide(notesG, S11, 0.5);
    Object.values(marks).forEach((m) => fade(m.mg, 0.0, S11, 0.6));
    const dashFor = (type) => (type === "actual" ? null : type === "target" ? "2 6" : "9 6");
    const trajG = mk("g", {}, XW);
    const heads11 = {};
    const steps = 4;
    const tJ = S11 + S(1.0), stepDur = 1.5;
    Object.keys(cfg.trajectories).forEach((tid) => {
      const pts = cfg.trajectories[tid];
      const col = th.teams[tid] || th.ink;
      const g = mk("g", {}, trajG);
      regTeam(tid, g);
      pts.forEach((p, j) => {
        if (j > 0) {
          const a = pts[j - 1];
          const seg = mk("path", { d: `M ${sx(a.x)} ${sy(a.y)} L ${sx(p.x)} ${sy(p.y)}`, stroke: col, "stroke-width": 3, fill: "none", "stroke-linecap": "round" }, g);
          const len = seg.getTotalLength();
          const dash = dashFor(p.type);
          // dashed segments reveal via a mask-like clip: grow along the path
          const at = tJ + S((j - 1) * stepDur);
          fx(at, S(stepDur * 0.9), (v) => {
            const l = len * easeInOut(v);
            seg.setAttribute("opacity", l > 1 ? 1 : 0);
            if (dash) {
              const [d1, d2] = dash.split(" ").map(Number);
              const arr = [];
              let acc = 0;
              while (acc < l) { const s_ = Math.min(d1, l - acc); arr.push(s_, d2); acc += d1 + d2; }
              arr.push(0, len * 2);
              seg.setAttribute("stroke-dasharray", arr.join(" "));
            } else seg.setAttribute("stroke-dasharray", `${l} ${len * 2}`);
          });
        }
        const pdo = mk("g", { transform: `translate(${sx(p.x)} ${sy(p.y)})` }, g);
        const pd = mk("g", {}, pdo);
        mk("circle", { r: j === 0 ? 5 : 7, fill: j === pts.length - 1 ? col : "#fff", stroke: col, "stroke-width": 2.4 }, pd);
        if (j > 0) txt(pd, JY.quarters[p.q] || p.q, 0, -17, { size: 11.5, mono: true, weight: 600, fill: col });
        tip(pd, `${L.teams[tid] || tid} · ${JY.quarters[p.q] || p.q}: +${p.x}% ${TM.prod} · −${p.y}% ${TM.lead} (${L.dataTag[p.type] || p.type})`);
        hidden(pd, { scale: 0.3 });
        show(pd, j === 0 ? tJ - S(0.5) : tJ + S((j - 1) * stepDur + stepDur * 0.85), 0.35, "back.out(2)");
      });
      const last = pts[pts.length - 1];
      const nm = txt(g, L.teams[tid] || tid, sx(last.x) + 14, sy(last.y) + 2, { size: 15, weight: 700, anchor: "start", fill: col });
      hidden(nm);
      show(nm, tJ + S((pts.length - 1) * stepDur), 0.5);
      heads11[tid] = g;
    });
    void steps;
    const qLbl = mk("g", {}, XW);
    const qTxt = txt(qLbl, "", PX.x1 - 16, PX.y0 + 60, { size: 40, weight: 800, fill: th.heading, anchor: "end", opacity: 0.18 });
    fx(tJ - S(0.5), S(stepDur * 4 + 0.5), (v) => {
      const idx = Math.min(4, Math.floor(v * 4 + 0.15));
      qTxt.textContent = v <= 0 ? "" : `2027 · ${JY.quarters[["base", "q1", "q2", "q3", "q4"][idx]]}`;
    });
    // legend of line styles
    const styG = mk("g", {}, XW);
    ["illustrative", "actual", "target"].forEach((ty, i) => {
      mk("path", { d: `M 1520 ${244 + i * 40} H 1580`, stroke: th.ink, "stroke-width": 3, "stroke-dasharray": dashFor(ty), "stroke-linecap": "round" }, styG);
      txt(styG, JY.styles[ty], 1594, 244 + i * 40, { size: 15, anchor: "start" });
    });
    hidden(styG, { x: 12 });
    show(styG, S11 + S(0.4), 0.6);
    // feedback loop
    const loopG = mk("g", {}, XW);
    const lc = { x: 1690, y: 650 }, lr = 112;
    mk("circle", { cx: lc.x, cy: lc.y, r: lr, fill: "none", stroke: th.heading, "stroke-width": 1.6, "stroke-dasharray": "4 5" }, loopG);
    JY.loop.forEach((s, i) => {
      const a = ((-90 + i * 90) * Math.PI) / 180;
      const x = lc.x + lr * Math.cos(a), y = lc.y + lr * Math.sin(a);
      chip(loopG, s, x, y, { size: 13.5, h: 30, weight: 600, textFill: th.heading, stroke: th.heading, fill: "#fff", r: 15 });
    });
    const ldot = mk("circle", { r: 6, fill: th.heading }, loopG);
    hidden(loopG, { scale: 0.8 });
    const tLoop = tJ + S(stepDur * 4 + 0.4);
    show(loopG, tLoop, 0.7);
    fx(tLoop, S(5), (v) => {
      const a = (-90 + 45 + v * 720) * Math.PI / 180;
      ldot.setAttribute("cx", lc.x + lr * Math.cos(a));
      ldot.setAttribute("cy", lc.y + lr * Math.sin(a));
    });
    beat("s11.start", S11); beat("s11.traj", tJ); beat("s11.loop", tLoop);
    t = caption(L.cap.s11, tLoop + S(0.4), Math.max(HOLD("journey"), S(4.6)), { key: true });
    dataTag("illustrative", S11, t);
    hide(XW, t - S(0.6), 0.6);
    eyebrow("journey", S11, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  SCENE 12 — Build the transformation framework together
    // ═════════════════════════════════════════════════════════════════════════
    const S12 = t;
    const TG = L.together;
    const GW2 = world();
    to(GW2, { opacity: 1 }, S12, S(0.6));
    const cc = { x: 960, y: 540 };
    const ctr = mk("g", { transform: `translate(${cc.x} ${cc.y})` }, GW2);
    const ctrIn = mk("g", {}, ctr);
    mk("circle", { r: 150, fill: th.aiSoft, stroke: th.heading, "stroke-width": 2.4 }, ctrIn);
    glyph(ctrIn, "stack", 0, -52, th.heading, 1.6);
    para(ctrIn, TG.center, 0, 4, 220, { size: 18, weight: 700, fill: th.heading, ls: "0.06em", lh: 24, vcenter: true });
    hidden(ctrIn, { scale: 0.7 });
    show(ctrIn, S12 + S(0.3), 0.8, "back.out(1.4)");
    const tPos = [[230, 190], [1690, 190], [230, 890], [1690, 890]];
    teams.forEach((tm, i) => {
      const col = th.teams[tm.id];
      const g = mk("g", { transform: `translate(${tPos[i][0]} ${tPos[i][1]})` }, GW2);
      const inner = mk("g", {}, g);
      mk("circle", { r: 54, fill: "#fff", stroke: col, "stroke-width": 2.4, filter: "url(#av-shadow)" }, inner);
      glyph(inner, "users", 0, -4, col, 1.6);
      txt(inner, L.teams[tm.id], 0, 78, { size: 18, weight: 700, fill: th.ink });
      hidden(inner, { scale: 0.6 });
      show(inner, S12 + S(0.8 + i * 0.2), 0.6, "back.out(1.6)");
      const d = `M ${tPos[i][0]} ${tPos[i][1]} L ${cc.x} ${cc.y}`;
      for (let r = 0; r < 2; r++) dot(GW2, d, col, S12 + S(1.8 + i * 0.3 + r * 3.4), S(1.6), { r: 5 });
    });
    const erx = 560, ery = 320;
    mk("ellipse", { cx: cc.x, cy: cc.y, rx: erx, ry: ery, fill: "none", stroke: th.line, "stroke-width": 1.6, "stroke-dasharray": "4 6" }, GW2);
    TG.steps.forEach((s, i) => {
      const a = ((-90 + i * (360 / TG.steps.length)) * Math.PI) / 180;
      const x = cc.x + erx * Math.cos(a), y = cc.y + ery * Math.sin(a);
      const c = chip(GW2, s, x, y, { size: 15, h: 38, weight: 600, fill: "#fff", stroke: th.heading, textFill: th.ink, glyph: "tick", glyphColor: th.heading, r: 19 });
      chip(c.g, String(i + 1), -c.w / 2 - 2, -c.h / 2 + 1, { size: 10, h: 18, w: 22, mono: true, fill: th.heading, stroke: th.heading, textFill: "#fff", r: 9, pad: 4 });
      hidden(c.g, { scale: 0.7 });
      show(c.g, S12 + S(2.2 + i * 0.35), 0.45, "back.out(1.8)");
    });
    const ringDot = mk("g", {}, GW2);
    mk("circle", { r: 16, fill: th.heading, opacity: 0.15 }, ringDot);
    mk("circle", { r: 7, fill: th.heading }, ringDot);
    init(ringDot, { opacity: 0 });
    const tRing = S12 + S(2.2 + TG.steps.length * 0.35);
    to(ringDot, { opacity: 1 }, tRing, S(0.3));
    fx(tRing, S(7), (v) => {
      const a = ((-90 + 18 + v * 540) * Math.PI) / 180;
      ringDot.setAttribute("transform", `translate(${cc.x + erx * Math.cos(a)} ${cc.y + ery * Math.sin(a)})`);
    });
    const tagG = mk("g", {}, GW2);
    chip(tagG, TG.tag, cc.x, cc.y + 194, { size: 15, h: 34, italic: true, textFill: th.heading, stroke: th.heading, fill: "#fff", dash: "4 3", r: 17 });
    hidden(tagG, { y: 8 });
    show(tagG, tRing + S(0.6), 0.6);
    beat("s12.start", S12); beat("s12.ring", tRing); beat("s12.cap", tRing + S(1.4));
    t = caption(L.cap.s12, tRing + S(1.4), HOLD("together"), { key: true });
    t = Math.max(t, tRing + S(7));
    hide(GW2, t - S(0.6), 0.6);
    eyebrow("together", S12, t);

    // ═════════════════════════════════════════════════════════════════════════
    //  FINAL — Strategic vision
    // ═════════════════════════════════════════════════════════════════════════
    const S13 = t;
    const VS = L.vision;
    to(E.cam, { x: 0, y: 0, scale: 1 }, S13, 0.001);
    to(E.root, { opacity: 1 }, S13, S(0.8));
    // all chips connected
    E.caps.forEach((c, i) => pulse(E.fxL, c.x, c.y, c.w, c.h, th.ai, S13 + S(0.6 + i * 0.12), 0.9, 17));
    const connected = new Set([].concat(...cfg.aiWaves));
    E.allChips.filter((ch) => !connected.has(ch.id)).forEach((ch, i) => connectLink(E, ch.id, S13 + S(1.4 + i * 0.05), 0.7));
    E.allChips.forEach((ch) => to(ch.badge, { opacity: 0 }, S13, 0.001));
    // shrink the ecosystem away, the team stays at the centre
    const tV = S13 + S(4.2);
    const VR = world();
    to(E.root, { opacity: 0.1 }, tV, S(1.0));
    to(VR, { opacity: 1 }, tV + S(0.3), S(0.8));
    const vrad = radial(VR, 960, 560, RC.vision.length, { counts: RC.vision });
    const vR0 = outerR(1), vR1 = outerR(RC.vision.length);
    vrad.setR(vR0);
    vrad.pics.forEach((p) => { if (p.layer > 0) hidden(p.g, { scale: 0.2 }); });
    fx(tV + S(1.2), S(3.6), (v) => vrad.setR(lerp(vR0, vR1, easeInOut(v))));
    vrad.pics.forEach((p, i) => {
      if (p.layer === 0) return;
      show(p.g, tV + S(1.2 + p.layer * 0.8 + (i % 24) * 0.02), 0.45, "back.out(2)");
    });
    const outP = [[330, 330], [1590, 330], [330, 790], [1590, 790]];
    const outG = ["bolt", "users", "shield", "chart"];
    VS.outcomes.forEach((s, i) => {
      const b = box(VR, { x: outP[i][0], y: outP[i][1], w: 420, h: 110, r: 18, stroke: th.heading, sw: 1.6 });
      mk("circle", { cx: -160, cy: 0, r: 28, fill: th.aiSoft }, b.content);
      glyph(b.content, outG[i], -160, 0, th.heading, 1.3);
      txt(b.content, s, -116, 0, { size: 24, weight: 700, fill: th.heading, anchor: "start" });
      hidden(b.g, { y: 14 });
      show(b.g, tV + S(2.4 + i * 0.6), 0.7);
    });
    const y26 = txt(VR, VS.y2026, W / 2, 140, { size: 30, weight: 600, fill: th.muted });
    const strike = mk("line", { x1: W / 2 - measure(VS.y2026, { size: 30, weight: 600 }) / 2 - 8, y1: 141, x2: W / 2 + measure(VS.y2026, { size: 30, weight: 600 }) / 2 + 8, y2: 141, stroke: th.muted, "stroke-width": 2 }, VR);
    const y27 = txt(VR, VS.y2027, W / 2, 140, { size: 42, weight: 800, fill: th.heading });
    hidden(y26, { y: 10 });
    init(strike, { opacity: 0, scaleX: 0, transformOrigin: "0% 50%" });
    hidden(y27, { y: 24 });
    const tY = tV + S(5.4);
    show(y26, tY, 0.6);
    to(strike, { opacity: 1, scaleX: 1 }, tY + S(1.2), S(0.6));
    to(y26, { opacity: 0, y: -30 }, tY + S(2.0), S(0.6), "power2.in");
    to(strike, { opacity: 0 }, tY + S(2.0), S(0.4));
    show(y27, tY + S(2.3), 0.9);
    beat("s13.start", S13); beat("s13.reach", tV); beat("s13.year", tY); beat("s13.final", tY + S(3.6));
    t = caption(VS.final, tY + S(3.6), HOLD("vision"), { key: true, size: 30, sub: VS.finalSub, y: 1000 });
    eyebrow("vision", S13, t);

    // ── keep timeline length = t ────────────────────────────────────────────
    const amb = { v: 0 };
    tl.fromTo(amb, { v: 0 }, { v: 1, duration: t, ease: "none", immediateRender: false }, 0);
    tl.seek(0, false);

    function setTeams(ids) {
      const on = new Set(ids);
      Object.keys(teamEls).forEach((id) => teamEls[id].forEach((el) => { el.style.display = on.has(id) ? "" : "none"; }));
    }

    return {
      timeline: tl,
      duration: tl.duration(),
      scenes: sceneMarks,
      svg,
      seek: (time) => tl.seek(time, false),
      setTeams,
      teamIds: teams.map((tm) => ({ id: tm.id, label: L.teams[tm.id], color: th.teams[tm.id] })),
      strings: L,
      beats,
    };
  }

  window.AIValue = { mount };
})();
