/*
 * MCP Explainer — client version, v2
 * ----------------------------------
 * Same story, scenes and timings as config-client.js, but MCP is no longer
 * drawn as one bus: it is several MCP servers. The agent enters each server
 * through one entry point; on the other side the server exposes tools, and
 * each tool reaches one or more systems (database tables, HTTP APIs, files),
 * possibly joining them.
 *
 * Load after config.js and config-client.js, with explainer-v2.js.
 * Voice-over: the French track is shared with v1; the English track is
 * data/narration/mcp-agentic-architecture-client-v2-en.yaml (scene 9 no
 * longer says "ten standard connections").
 */
(function () {
  const en = window.MCP_EXPLAINER_CONFIG;
  const fr = window.MCP_EXPLAINER_CONFIG_FR;

  en.title = "From a Business Question to a Coordinated Answer (v2)";
  fr.title = "D’une question métier à une réponse coordonnée (v2)";

  // Systems of v1 become the tools. Order and ids are unchanged (the calls
  // and the French overlay refer to them); `server` groups them, `tool` is
  // the function name shown on the card, `backends` what the tool reaches.
  const tools = {
    orders: { server: "exec",   tool: "orders.basket()",    join: true,
      backends: [{ label: "ORDERS", kind: "table" }, { label: "FILLS", kind: "table" }] },
    market: { server: "market", tool: "market.intraday()",
      backends: [{ label: "TICK DATABASE", kind: "table" }, { label: "MARKET DATA FEED", kind: "api" }] },
    tca:    { server: "exec",   tool: "tca.slippage()",
      backends: [{ label: "TCA ENGINE", kind: "api" }, { label: "BENCHMARKS", kind: "table" }] },
    news:   { server: "market", tool: "news.events()",
      backends: [{ label: "NEWS PROVIDER", kind: "api" }] },
    ref:    { server: "ref",    tool: "ref.instruments()",
      backends: [{ label: "INSTRUMENTS", kind: "table" }, { label: "TRADING CALENDARS", kind: "files" }] },
    docs:   { server: "ref",    tool: "docs.search()",
      backends: [{ label: "ALGO GUIDES", kind: "files" }] },
  };
  en.systems = en.systems.map((s) => Object.assign({}, s, tools[s.id], { sub: tools[s.id].tool }));

  en.mcpServers = [
    { id: "exec",   label: "EXECUTION MCP" },
    { id: "market", label: "MARKET MCP" },
    { id: "ref",    label: "REFERENCE MCP" },
  ];
  en.mcpKinds = { table: "TABLE", api: "HTTP API", files: "FILES" };
  en.mcpJoin = "JOIN";
  en.mcpServerTag = "MCP SERVER";

  // Scene 9: three servers between the agents and the systems; systems are
  // listed server by server so the links don't cross.
  en.multiAgent = Object.assign({}, en.multiAgent, {
    systems: ["ORDERS", "TCA", "MARKET DATA", "NEWS", "REFERENCE", "DOCS"],
    servers: ["EXECUTION MCP", "MARKET MCP", "REFERENCE MCP"],
  });
  en.server = Object.assign({}, en.server, { subtitle: "execution MCP server  ·  exposes your order history" });
  en.captions = Object.assign({}, en.captions, {
    s7OnceSub: "Each system is plugged in once, behind its MCP server",
  });

  // ── French ────────────────────────────────────────────────────────────────
  const frBackends = {
    orders: ["ORDRES", "EXÉCUTIONS"],
    market: ["BASE DE TICKS", "FLUX DE MARCHÉ"],
    tca: ["MOTEUR TCA", "BENCHMARKS"],
    news: ["FOURNISSEUR D’ACTUALITÉS"],
    ref: ["INSTRUMENTS", "CALENDRIERS"],
    docs: ["GUIDES DES ALGOS"],
  };
  fr.systems = fr.systems.map((s, i) => {
    const id = en.systems[i].id;
    return Object.assign({}, s, { sub: tools[id].tool, backends: frBackends[id].map((label) => ({ label })) });
  });
  fr.mcpServers = [{ label: "MCP EXÉCUTION" }, { label: "MCP MARCHÉ" }, { label: "MCP RÉFÉRENTIEL" }];
  fr.mcpKinds = { table: "TABLE", api: "API HTTP", files: "FICHIERS" };
  fr.mcpJoin = "JOINTURE";
  fr.mcpServerTag = "SERVEUR MCP";
  fr.multiAgent = Object.assign({}, fr.multiAgent, {
    systems: ["ORDRES", "TCA", "MARCHÉ", "ACTUALITÉS", "RÉFÉRENTIEL", "DOCS"],
    servers: ["MCP EXÉCUTION", "MCP MARCHÉ", "MCP RÉFÉRENTIEL"],
  });
  fr.server = Object.assign({}, fr.server, { subtitle: "serveur MCP exécution  ·  expose votre historique d’ordres" });
  fr.captions = Object.assign({}, fr.captions, {
    s7OnceSub: "Chaque système est branché une fois, derrière son serveur MCP",
  });
})();
