/*
 * AI Value — Rethinking the Entire IT Ecosystem · editable configuration
 * ----------------------------------------------------------------------
 * Everything configurable lives here: colours, timings, activities, AI
 * coverage statuses, delivery-time breakdowns, KPI definitions, team data,
 * quarterly trajectories, and every on-screen string (EN / FR).
 * The engine (engine.js) only reads this file.
 *
 * DATA STATUS — every number below is ILLUSTRATIVE (synthetic) until a team
 * replaces it with an approved measurement. Mark each figure with
 * `type: "illustrative" | "actual" | "target"`; the engine draws them with
 * different line styles and tags.
 *
 * Measurement rules the figures must respect (shown in the README too):
 *  - Productivity = comparable, quality-adjusted output per unit of human
 *    effort, against the team's own baseline. Never aggregate heterogeneous
 *    output categories without an agreed normalisation method.
 *  - Delivery lead time = elapsed working days between an agreed business
 *    demand start point and production deployment.
 *  - Improvements are not automatically attributed to AI.
 *
 * Tips
 *  - `speed` scales the whole animation (1.2 = 20% faster).
 *  - Labels are rendered on a 1920×1080 stage: keep them short.
 *  - French strings fall back to English, key by key, when missing.
 */
window.AI_VALUE_CONFIG = {
  speed: 1,

  // ─── Colours ────────────────────────────────────────────────────────────
  theme: {
    bg: "#FFFFFF",
    bgSoft: "#F4F7F5",
    ink: "#15211C",
    muted: "#5A6862",
    faint: "#98A39E",
    line: "#D8E0DC",
    heading: "#0B4A3A",     // dark green headings
    ai: "#0B4A3A",          // AI enablement layer
    aiSoft: "#E4F0EB",
    positive: "#15803D",
    negative: "#B42318",
    waiting: "#AEB7B3",
    font: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
    pillars: {
      eng:   { base: "#0E9384", ink: "#0B6E63", soft: "#E3F4F1" },  // teal green
      infra: { base: "#2F6BD6", ink: "#2456AE", soft: "#E6EEFB" },  // blue
      gov:   { base: "#7B4FD1", ink: "#6340AE", soft: "#EFE9FA" },  // purple
      inv:   { base: "#D98A0B", ink: "#94600A", soft: "#FBF1DF" },  // amber
    },
    // Two-dimensions timeline: one colour per delivery phase
    phases: {
      design: "#1F6F5C", dev: "#0E9384", wait: "#C3CBC7", review: "#3E7CB1",
      test: "#2F6BD6", valid: "#7B4FD1", deploy: "#0B4A3A",
    },
    // Lifecycle bars: what kind of time it is
    kinds: { human: "#0B4A3A", auto: "#3FB8A6", machine: "#8DB3EE", wait: "#C9D0CC" },
    // AI coverage statuses (shape + colour; never replaces pillar colours)
    status: {
      operational: "#15803D", emerging: "#15803D", opportunity: "#15803D",
      restricted: "#B42318", notAssessed: "#98A39E",
    },
    teams: { cash: "#0E9384", prime: "#2F6BD6", dec: "#7B4FD1", asset: "#D98A0B" },
  },

  // ─── Scene 1–2: the four-pillar ecosystem ───────────────────────────────
  // status: operational | emerging | opportunity | restricted | notAssessed
  // Statuses are a TEMPLATE to be filled in with each IT Lead. Only the two
  // facts given in the brief are set: coding assistants are in use, and
  // production agent usage is not enabled.
  pillars: [
    { id: "eng", activities: [
      { id: "analyse", status: "notAssessed" },
      { id: "build", status: "operational" },
      { id: "secure", status: "notAssessed" },
      { id: "run", status: "notAssessed" },
      { id: "modernize", status: "notAssessed" },
    ] },
    { id: "infra", groups: [
      { id: "core", activities: [
        { id: "servers", status: "notAssessed" },
        { id: "os", status: "notAssessed" },
        { id: "patching", status: "notAssessed" },
        { id: "network", status: "notAssessed" },
        { id: "compute", status: "notAssessed" },
      ] },
      { id: "app", activities: [
        { id: "buildinfra", status: "notAssessed" },
        { id: "cicd", status: "notAssessed" },
        { id: "deploy", status: "notAssessed" },
        { id: "envconfig", status: "notAssessed" },
        { id: "testenv", status: "notAssessed" },
        { id: "microdeps", status: "notAssessed" },
      ] },
    ] },
    { id: "gov", activities: [
      { id: "procurement", status: "notAssessed" },
      { id: "hwreq", status: "notAssessed" },
      { id: "infrareq", status: "notAssessed" },
      { id: "committees", status: "notAssessed" },
      { id: "itsvc", status: "notAssessed" },
      { id: "steering", status: "notAssessed" },
      { id: "approvals", status: "notAssessed" },
      { id: "budget", status: "notAssessed" },
      { id: "hiring", status: "notAssessed" },
    ] },
    { id: "inv", activities: [
      { id: "investigate", status: "notAssessed" },
      { id: "diagnose", status: "notAssessed" },
      { id: "support", status: "notAssessed" },
      { id: "respond", status: "notAssessed" },
      { id: "incidents", status: "restricted" },
      { id: "trading", status: "notAssessed" },
      { id: "logcode", status: "notAssessed" },
      { id: "rca", status: "notAssessed" },
      { id: "dataaccess", status: "notAssessed" },
      { id: "qa", status: "notAssessed" },
      { id: "unplanned", status: "notAssessed" },
    ] },
  ],
  // Order in which AI connects to activities in scene 2 (coding first)
  aiWaves: [
    ["build"],
    ["analyse", "secure"],
    ["cicd", "testenv", "deploy", "envconfig"],
    ["investigate", "logcode", "rca", "qa", "diagnose"],
    ["procurement", "infrareq", "approvals", "steering"],
    ["run", "modernize", "patching"],
  ],
  aiCapabilities: ["assistants", "agents", "orchestration", "mcp", "bizContext", "techContext", "skills", "workflow"],

  // ─── Scenes 3 & 7: delivery timelines (ILLUSTRATIVE) ────────────────────
  // Each phase lists chunks [kind, days]; kinds: human | auto | machine | wait.
  // Phase days = sum of chunks. Human effort = sum of "human" chunks.
  timelines: {
    type: "illustrative",
    phases: ["design", "dev", "wait", "review", "test", "valid", "deploy"],
    today: {
      design: [["human", 2]],
      dev: [["human", 4.5], ["machine", 0.5]],
      wait: [["wait", 3]],
      review: [["human", 0.5], ["wait", 0.5]],
      test: [["human", 2], ["machine", 1], ["wait", 1]],
      valid: [["human", 1], ["wait", 1]],
      deploy: [["human", 0.5], ["machine", 0.5]],
    },
    codingOnly: {
      design: [["human", 2]],
      dev: [["human", 1.5], ["auto", 0.3], ["machine", 0.2]],
      wait: [["wait", 3]],
      review: [["human", 0.5], ["wait", 0.5]],
      test: [["human", 2], ["machine", 1], ["wait", 1]],
      valid: [["human", 1], ["wait", 1]],
      deploy: [["human", 0.5], ["machine", 0.5]],
    },
    aiEnabled: {
      design: [["human", 0.5], ["auto", 0.5]],
      dev: [["human", 1], ["auto", 0.7], ["machine", 0.3]],
      wait: [["wait", 1]],
      review: [["human", 0.5], ["auto", 0.5]],
      test: [["human", 1], ["auto", 1], ["machine", 1]],
      valid: [["human", 1], ["wait", 1]],
      deploy: [["auto", 0.5], ["machine", 0.5]],
    },
  },
  lifecycle: ["demand", "analysis", "codeLog", "design", "dev", "review", "testing", "security", "validation", "deployment", "production"],
  lifecycleAI: ["analysis", "codeLog", "design", "testing", "review", "security", "deployment"],
  ongoing: ["postprod", "monitoring", "run", "maintenance", "refactoring", "modernization"],

  // ─── Scene 5: governance journey (ILLUSTRATIVE, days) ───────────────────
  governance: {
    type: "illustrative",
    today:    { effort: 4,   waiting: 15 },
    assisted: { effort: 1.5, waiting: 15 },
    redesign: { effort: 1.5, waiting: 8 },
  },

  // ─── Scene 6: infrastructure queue simulation (ILLUSTRATIVE) ────────────
  infra: {
    arrivalStart: 1.0,     // items / second entering the pipeline at start
    arrivalEnd: 3.0,       // after AI-enabled teams ramp up
    testCapacity: 1.2,     // items / second the test stage can absorb
    leverCapacity: [1.7, 2.2, 2.6, 2.9, 3.2, 3.4, 3.6, 3.8], // after each lever
  },

  // ─── Scene 7: business reach (ILLUSTRATIVE) ─────────────────────────────
  reach: {
    sectors: ["clients", "markets", "projects", "services"],
    sectorColors: ["#0E9384", "#2F6BD6", "#7B4FD1", "#D98A0B"],
    today: [3],          // pictograms per sector, per radial layer
    expanded: [3, 4, 5],
    vision: [3, 4, 5, 6],
  },

  // ─── Scene 9: maturity framework (values: null = to be measured) ────────
  // kind: leading | operational | business | guardrail
  maturity: [
    { id: "speed", kind: "operational", metrics: ["leadTime", "waitTime", "deployTime", "invResponse"] },
    { id: "productivity", kind: "operational", metrics: ["outputPerDay", "effortPerDeliverable", "invEffort", "capacityReleased"] },
    { id: "quality", kind: "guardrail", metrics: ["regressions", "escaped", "cfr", "incidents"] },
    { id: "reliability", kind: "guardrail", metrics: ["availability", "recovery", "techDebt", "recurring", "maintainability"] },
    { id: "adoption", kind: "leading", metrics: ["sustainedUsage", "workflowCoverage", "penetration"] },
    { id: "scale", kind: "leading", metrics: ["reusableAgents", "mcpCoverage", "patterns", "prodReadiness", "infraScale", "automatedWorkflows"] },
    { id: "cost", kind: "business", metrics: ["costPerOutcome", "modelConsumption", "infraCost"] },
  ],
  // Fill with real numbers, e.g. { leadTime: { cash: { value: "-12%", type: "actual" } } }
  metricValues: {},

  // ─── Scenes 10–11: cross-team matrix (ILLUSTRATIVE) ─────────────────────
  matrix: {
    xRange: [-20, 80],      // productivity improvement (%)
    yRange: [-20, 60],      // delivery lead time reduction (%)
    xThreshold: 30,         // quadrant boundaries (configurable)
    yThreshold: 25,
  },
  teams: [
    { id: "cash", productivity: 45, leadTime: 39, type: "illustrative" },
    { id: "prime", productivity: 60, leadTime: 15, type: "illustrative" },
    { id: "dec", productivity: 25, leadTime: 30, type: "illustrative" },
    { id: "asset", productivity: 35, leadTime: 20, type: "illustrative" },
  ],
  // Quarterly trajectories 2027. type per point: illustrative | actual | target
  trajectories: {
    cash: [
      { q: "base", x: 0, y: 0, type: "illustrative" },
      { q: "q1", x: 12, y: 5, type: "illustrative" },
      { q: "q2", x: 25, y: 15, type: "illustrative" },
      { q: "q3", x: 35, y: 28, type: "illustrative" },
      { q: "q4", x: 45, y: 39, type: "illustrative" },
    ],
    prime: [
      { q: "base", x: 0, y: 0, type: "illustrative" },
      { q: "q1", x: 20, y: 3, type: "illustrative" },
      { q: "q2", x: 35, y: 6, type: "illustrative" },
      { q: "q3", x: 48, y: 10, type: "illustrative" },
      { q: "q4", x: 60, y: 15, type: "illustrative" },
    ],
    // Configurable placeholders — replace with each team's own data
    dec: [
      { q: "base", x: 0, y: 0, type: "illustrative" },
      { q: "q1", x: 5, y: 8, type: "illustrative" },
      { q: "q2", x: 12, y: 16, type: "illustrative" },
      { q: "q3", x: 18, y: 24, type: "illustrative" },
      { q: "q4", x: 25, y: 30, type: "illustrative" },
    ],
    asset: [
      { q: "base", x: 0, y: 0, type: "illustrative" },
      { q: "q1", x: 8, y: 4, type: "illustrative" },
      { q: "q2", x: 18, y: 9, type: "illustrative" },
      { q: "q3", x: 27, y: 14, type: "illustrative" },
      { q: "q4", x: 35, y: 20, type: "illustrative" },
    ],
  },

  // ─── Scene durations (seconds of "hold" after each scene's build) ───────
  holds: {
    // Seconds the closing caption of each scene stays up; sized so the
    // English voice-over (data/narration/ai-value-en.yaml) fits each scene.
    ecosystem: 6.5, ai: 10, lifecycle: 10, investigation: 9.5, governance: 9.5, infra: 4,
    twoDims: 12, levels: 12.5, maturity: 10, matrix: 11, journey: 6, together: 9, vision: 12.5,
  },

  // ═══════════════════════════════════════════════════════════════════════
  strings: {
    en: {
      title: "AI Value — Rethinking the Entire IT Ecosystem",
      dataTag: { illustrative: "ILLUSTRATIVE", actual: "ACTUAL", target: "TARGET", template: "TEMPLATE · TO BE COMPLETED WITH IT LEADS" },
      scenes: {
        ecosystem: "The IT ecosystem",
        ai: "AI across the ecosystem",
        lifecycle: "The engineering lifecycle",
        investigation: "Investigation & support",
        governance: "Bureaucracy & governance",
        infra: "The shifting bottleneck",
        twoDims: "Two dimensions of AI value",
        levels: "Enablement to value",
        maturity: "Measuring maturity",
        matrix: "Cross-team value map",
        journey: "The 2027 journey",
        together: "Build it together",
        vision: "Strategic vision",
      },

      intro: { title: "AI Value — Beyond Coding Speed", sub: "Equity IT · 2027 transformation", coding: "coding", team: "IT TEAM" },

      pillars: {
        eng: "Engineering & Delivery",
        infra: "Infrastructure & Platform",
        gov: "Bureaucracy & Governance",
        inv: "Investigation & Support",
      },
      groups: { core: "Core infrastructure", app: "Application infrastructure" },
      activities: {
        analyse: "Analyse & Design", build: "Build & Test", secure: "Secure & Remediate", run: "Run & Maintain", modernize: "Modernize",
        servers: "Server operations", os: "Operating systems", patching: "Patching & upgrades", network: "Network", compute: "Compute & storage",
        buildinfra: "Build infrastructure", cicd: "CI/CD pipelines", deploy: "Software deployment", envconfig: "Environment config", testenv: "Test environments", microdeps: "Microservice dependencies",
        procurement: "Procurement", hwreq: "Hardware & service requests", infrareq: "Infrastructure requests", committees: "Project committees", itsvc: "IT SVC", steering: "Governance & steering", approvals: "Approval workflows", budget: "Budget approval", hiring: "Hiring",
        investigate: "Investigate", diagnose: "Diagnose", support: "Support", respond: "Respond", incidents: "Production incidents", trading: "Trading & order investigations", logcode: "Log & code analysis", rca: "Root cause analysis", dataaccess: "Data access", qa: "Technical & business Q&A", unplanned: "Unplanned activities",
      },
      codingHere: "coding lives here",
      capabilities: {
        assistants: "AI assistants", agents: "Specialized agents", orchestration: "Agent orchestration", mcp: "MCP servers & tools",
        bizContext: "Business context", techContext: "Technical context", skills: "Reusable skills", workflow: "Workflow automation",
      },
      aiLayer: "AI ENABLEMENT LAYER",
      statusTitle: "AI COVERAGE",
      statuses: {
        operational: "Already operational", emerging: "Emerging / in development", opportunity: "Opportunity identified",
        restricted: "Currently restricted", notAssessed: "Not yet assessed",
      },
      prodLock: "Production agent usage: not enabled in our current setup",

      lifecycle: {
        stages: {
          demand: "Business demand", analysis: "Analysis", codeLog: "Code & log analysis", design: "Design & planning", dev: "Development",
          review: "Code review", testing: "Testing", security: "Security & remediation", validation: "Validation", deployment: "Deployment", production: "Production",
        },
        documentation: "DOCUMENTATION — continuous, throughout the lifecycle",
        ongoingTitle: "BEYOND PRODUCTION",
        ongoing: { postprod: "Post-production checks", monitoring: "Monitoring", run: "Run", maintenance: "Maintenance", refactoring: "Periodic refactoring", modernization: "Modernization" },
        rows: { today: "Today", codingOnly: "AI on coding only", aiEnabled: "AI across the lifecycle" },
        kinds: { human: "Active human effort", auto: "Automated execution", machine: "Machine execution time", wait: "Waiting time" },
        elapsed: "elapsed", effort: "person-days of human effort",
        days: "d",
        codingGain: "Coding time −{a}%  →  delivery time only −{b}%",
        requirement: "REQ",
      },
      phases: { design: "Analysis & Design", dev: "Development", wait: "Waiting time", review: "Review", test: "Testing", valid: "Validation", deploy: "Deployment" },

      investigation: {
        requests: ["Production incident", "Trading question", "Order investigation", "Technical question", "Data request", "Log analysis", "Root cause analysis", "Business Q&A"],
        engineers: ["Engineer", "Engineer", "Engineer"],
        systems: ["Source code", "Application logs", "KDB", "Monitoring", "Technical docs", "Business data & context"],
        interrupt: "interrupted",
        switches: "context switches",
        assistant: "INVESTIGATION & Q&A ASSISTANT",
        mcp: "AUTHORIZED MCP TOOLS",
        readOnly: "existing production access rules apply",
        flow: ["Incoming request", "Context enrichment", "Investigation agent", "MCP tools & data", "Evidence gathering", "Diagnosis", "Human validation", "Response"],
        reduce: ["Manual information retrieval", "Context switching", "Diagnostic effort", "Investigation time", "Dependency on individual experts"],
        reduceTitle: "POTENTIAL REDUCTION",
        capacityTitle: "ENGINEERING CAPACITY",
        planned: "Planned work",
        unplanned: "Unplanned",
        released: "Released capacity",
        reinvest: ["Planned development", "Business projects", "Modernization", "Platform transformation"],
      },

      governance: {
        processesTitle: "PROCESSES THAT CONSUME IT CAPACITY",
        processes: ["Procurement", "Hardware & service requests", "Infrastructure requests", "Project committees", "IT SVC", "Governance & steering", "Budget approvals", "Hiring", "Approval cycles"],
        manual: ["Collect information", "Prepare documents", "Fill requests", "Coordinate stakeholders", "Wait for decisions"],
        rows: { today: "Today", assisted: "AI-assisted", redesign: "+ process redesign" },
        effort: "Administrative effort",
        waiting: "Organizational waiting",
        queue: "APPROVAL QUEUE",
        aiHelps: ["Document preparation", "Request generation", "Information gathering", "Context enrichment", "Governance reporting", "Compliance evidence", "Workflow coordination"],
        redesignHelps: ["Parallel reviews", "Pre-approved templates", "Clear decision thresholds"],
        controls: "Mandatory controls and approval responsibilities stay in place",
        days: "d",
      },

      infra: {
        source: "AI-ENABLED TEAMS",
        sourceSub: "engineering output",
        stations: ["Build & CI/CD", "Test environments & regression", "Validation", "Deployment", "Production"],
        core: "CORE INFRASTRUCTURE  ·  servers · OS · network · compute & storage",
        app: "APPLICATION INFRASTRUCTURE  ·  CI/CD · environments · microservices",
        queue: "queued",
        rateIn: "output",
        capacity: "capacity",
        perSec: "/s",
        brute: "Brute force cannot test every scenario",
        bottleneck: "THE BOTTLENECK MOVES DOWNSTREAM",
        levers: ["Scalable testing infrastructure", "Intelligent test selection", "AI-assisted impact analysis", "Parallel execution", "On-demand environments", "Microservice virtualization", "Infrastructure modernization", "Automated deployment workflows"],
      },

      twoDims: {
        title: "The Two Dimensions of AI Value",
        subtitle: "Produce More. Deliver Faster.",
        today: "TODAY",
        ai: "AI-ENABLED",
        demand: "Business Demand",
        production: "Production",
        days: "days",
        elapsed: "elapsed working days",
        saved: "{n} days saved",
        effort: "human effort",
        personDays: "person-days",
        upper: "TIME TO MARKET COMPRESSION",
        lower: "PRODUCTIVITY EXPANSION",
        team: "IT TEAM",
        current: "Current Business Reach",
        expanded: "Expanded Business Reach",
        leverage: "AI Leverage Effect",
        sectors: { clients: "Clients", markets: "Stocks & Markets", projects: "Projects", services: "Services" },
        same: "same team, same size",
        final: "Produce More. Deliver Faster.",
        finalSub: "Same Engineering Capacity. Expanded Business Reach. Greater Business Value.",
        note: "Illustrative figures. Elapsed days saved ≠ human effort saved. Neither dimension automatically causes the other.",
      },

      levels: {
        items: [
          { title: "AI Enablement", q: "What capabilities are we enabling?", list: ["Assistants", "Agents", "MCP", "Business context", "Technical context", "Skills", "Tooling"] },
          { title: "IT Transformation", q: "How are we changing the way IT operates?", list: ["Workflow coverage", "Adoption", "Automation", "Reusable capabilities", "Standardized patterns", "Industrialization", "Scalability"] },
          { title: "Value Realization", q: "What measurable outcomes are we generating?", list: ["Faster delivery", "Increased productivity", "Improved quality", "Greater reliability", "Improved maintainability", "Expanded business capabilities"] },
        ],
        level: "LEVEL",
        gap1: "tools deployed ≠ workflows transformed",
        gap2: "workflows transformed ≠ value delivered",
        tags: ["ENABLER", "PROCESS", "OUTCOME"],
      },

      maturity: {
        question: "How do we measure actual transformation progress with hard numbers?",
        dims: {
          speed: "Speed", productivity: "Productivity", quality: "Quality", reliability: "Reliability & Maintainability",
          adoption: "AI Adoption", scale: "Scalability & Industrialization", cost: "Cost Efficiency",
        },
        kinds: { leading: "Leading indicator", operational: "Operational outcome", business: "Business outcome", guardrail: "Quality / risk guardrail" },
        metrics: {
          leadTime: "Delivery lead time", waitTime: "Waiting time", deployTime: "Deployment time", invResponse: "Investigation response time",
          outputPerDay: "Comparable output per person-day", effortPerDeliverable: "Effort per deliverable", invEffort: "Investigation effort", capacityReleased: "Capacity released",
          regressions: "Regression defects", escaped: "Escaped defects", cfr: "Change failure rate", incidents: "Production incidents",
          availability: "Service availability", recovery: "Recovery time", techDebt: "Technical debt", recurring: "Recurring issues", maintainability: "Maintainability indicators",
          sustainedUsage: "Active & sustained usage", workflowCoverage: "Workflow coverage", penetration: "AI-assisted activity penetration",
          reusableAgents: "Reusable agent capabilities", mcpCoverage: "MCP coverage", patterns: "Standardized patterns", prodReadiness: "Production readiness", infraScale: "Infrastructure scalability", automatedWorkflows: "Automated workflows",
          costPerOutcome: "Cost per successful outcome", modelConsumption: "Model consumption", infraCost: "Infrastructure costs",
        },
        tbm: "to be measured",
        noScore: "No composite maturity score until a methodology is agreed",
        legendTitle: "INDICATOR TYPES",
        prime: "DESIGN PRINCIPLES · PATTERNS · REUSABLE TOOLING — Prime focus",
        primeAreas: ["UI workflows", "System integration", "Application architecture", "Common engineering capabilities"],
      },

      teams: { cash: "Cash Equity", prime: "Prime", dec: "DEC", asset: "Asset Servicing" },
      matrix: {
        x: "Productivity Improvement (%)",
        y: "Delivery Lead Time Reduction (%)",
        quadrants: { tl: "Process Optimization", tr: "Full Transformation", bl: "Limited Impact", br: "Capacity Released" },
        prod: "productivity", lead: "lead time",
        notes: ["Each team vs its own baseline", "Comparable workload", "Not a ranking", "Equal markers: no capacity weighting"],
        constraint: "high productivity, delivery still constrained by testing, infrastructure or organisation",
      },
      journey: {
        quarters: { base: "Baseline", q1: "Q1", q2: "Q2", q3: "Q3", q4: "Q4" },
        styles: { illustrative: "Illustrative scenario", actual: "Actual measurement", target: "Future target" },
        loop: ["Measure", "Identify bottlenecks", "Transform", "Measure again"],
      },
      together: {
        center: "COMMON TRANSFORMATION FRAMEWORK",
        steps: ["Collect team perspectives", "Understand existing approaches", "Compare frameworks", "Collect operational data", "Battle-test assumptions & numbers", "Establish baselines", "Define meaningful metrics", "Identify reusable capabilities", "Agree objectives", "Collect feedback continuously"],
        tag: "A foundation for discussion, not a finalized assessment",
      },
      vision: {
        connect: ["AI assistants", "Agents", "MCP", "Business & technical context", "Reusable patterns", "Automated workflows"],
        outcomes: ["Faster Delivery", "Greater Productivity", "Sustainable Quality", "Scalable Business Value"],
        y2026: "2026 — AI Adoption",
        y2027: "2027 — AI-driven IT Transformation",
        final: "AI is not simply an engineering productivity accelerator. It is a potential business capacity multiplier.",
        finalSub: "Same Engineering Capacity. Expanded Business Reach. Faster Delivery.",
      },

      cap: {
        s1: "Coding is only one part of the IT operating model.",
        s2a: "AI arrives first where we code…",
        s2b: "AI value must be explored across the entire IT ecosystem, not just software development.",
        s3a: "Coding time −{a}%… yet delivery time only −{b}%.",
        s3b: "Improving one activity does not necessarily optimize the entire delivery path.",
        s4a: "Every interruption costs a context switch, and a hunt for information.",
        s4b: "AI can release engineering capacity by transforming unplanned IT activities, not just planned software development.",
        s5a: "AI shrinks the effort. The queue is still there.",
        s5b: "Productivity gains won’t fully translate into faster delivery unless administrative and organizational bottlenecks are addressed.",
        s6a: "More output, same test capacity: the queue moves downstream.",
        s6b: "AI transformation requires the entire delivery ecosystem to scale, not just engineering teams.",
        s8: "AI adoption is an enabler. Transformation is the process. Value realization is the outcome.",
        s9: "Measure overall transformation progress, not simply AI usage.",
        s10a: "Some teams gain productivity, yet stay constrained by testing, infrastructure or organisation.",
        s10b: "Different teams, different outcomes: one shared measurement framework.",
        s11: "Track transformation journeys throughout 2027, rather than isolated adoption metrics.",
        s12: "A framework built with the teams, not imposed on them.",
      },

      // Short presenter narration, one paragraph per scene
      narration: {
        ecosystem: "When we talk about AI in IT, we usually picture one engineer writing code faster. But zoom out: that engineer belongs to a team, and the team sits inside a whole ecosystem. Engineering and delivery, infrastructure and platform, bureaucracy and governance, investigation and support, all connected. Coding is only one part of the IT operating model.",
        ai: "AI is not a tool for one activity: it is a layer that runs through all four pillars. Assistants, specialized agents, orchestration, MCP servers, business and technical context, reusable skills, workflow automation. It started with coding; it now extends to analysis, testing, infrastructure, investigation, governance and maintenance. The coverage status of each activity is a template we will fill in together, and production agent usage is not enabled in our current setup.",
        lifecycle: "Let’s zoom into delivery. A demand crosses eleven stages before it reaches production, with documentation all along and ongoing duties afterwards. If AI makes coding 60% faster and nothing else changes, an 18-day delivery becomes 15 days: only 17% faster. When AI supports analysis, review, testing, security and deployment preparation, the same delivery takes 11 days. Improving one activity does not optimize the whole path.",
        investigation: "Much of our capacity goes to unplanned work: incidents, trading questions, order investigations, data requests. Each one interrupts an engineer, who then hunts through code, logs, KDB, monitoring and documentation. An investigation assistant, connected through authorized MCP tools, can gather evidence and propose a diagnosis, while a human validates the answer and production access rules stay in place. The capacity released goes back to planned work.",
        governance: "Procurement, infrastructure requests, committees, budgets, hiring: these processes consume real engineering time. AI can prepare documents, generate requests and assemble evidence, and the manual effort shrinks. But the approval queue is still there. Only process redesign shortens the wait, and mandatory controls stay in place.",
        infra: "Now suppose AI-enabled teams produce much more. Testing and environment capacity stays the same, and a queue builds up downstream. The bottleneck has moved from development to execution, and brute force cannot test every scenario. Scalable test infrastructure, intelligent test selection, impact analysis, parallel execution, on-demand environments: the whole delivery ecosystem must scale.",
        twoDims: "This is the heart of the story: two dimensions of AI value. Time to market compresses: the same delivery goes from 18 to 11 elapsed working days, 7 days saved, which is not the same thing as human effort saved. In parallel, the same team, unchanged in size, can reach more clients, more instruments and markets, more projects and more services. The figures are illustrative, and neither dimension automatically causes the other. Produce more, deliver faster.",
        levels: "Three levels. Enablement: which capabilities do we provide? Transformation: how do we change the way IT works? Value realization: which measurable outcomes do we generate? Deploying tools does not transform workflows, and transforming workflows does not guarantee value. Adoption is the enabler, transformation the process, value the outcome.",
        maturity: "So how do we measure progress with hard numbers? Not with a single adoption percentage. Seven dimensions: speed, productivity, quality, reliability and maintainability, adoption, scalability and cost. Some are leading indicators, some operational or business outcomes, some guardrails. Every value slot is empty on purpose: it will be filled with each team’s data, and there is no composite score until we agree a methodology.",
        matrix: "Each team can be placed on two axes: productivity improvement, and delivery lead time reduction. With illustrative data, Cash Equity transforms on both, Prime gains a lot of productivity but delivery remains constrained, DEC mostly optimizes its process. This is not a ranking: each team is measured against its own baseline.",
        journey: "What matters is the trajectory. Quarter after quarter in 2027, we can see where teams progress, where constraints remain, and where more transformation is needed. Measure, identify bottlenecks, transform, measure again.",
        together: "This framework is a starting point. Together with Cash Equity, Prime, DEC and Asset Servicing, we will collect perspectives, compare approaches, gather data, battle-test the numbers, set baselines and agree objectives, then keep collecting feedback.",
        vision: "Back to the whole ecosystem, now connected through assistants, agents, MCP, context, reusable patterns and automated workflows. The team stays the same size; its business reach expands. 2026 was the year of AI adoption. 2027 is the year of AI-driven IT transformation. AI is not just a productivity accelerator: it is a potential business capacity multiplier.",
      },
    },

    // ═══════════════════════════════════════════════════════════════════════
    fr: {
      title: "Valeur de l’IA — Repenser tout l’écosystème IT",
      dataTag: { illustrative: "ILLUSTRATIF", actual: "MESURÉ", target: "CIBLE", template: "MODÈLE · À COMPLÉTER AVEC LES IT LEADS" },
      scenes: {
        ecosystem: "L’écosystème IT",
        ai: "L’IA dans tout l’écosystème",
        lifecycle: "Le cycle d’ingénierie",
        investigation: "Investigation & support",
        governance: "Bureaucratie & gouvernance",
        infra: "Le goulet qui se déplace",
        twoDims: "Les deux dimensions de valeur",
        levels: "De l’outil à la valeur",
        maturity: "Mesurer la maturité",
        matrix: "Carte de valeur par équipe",
        journey: "Le parcours 2027",
        together: "Construire ensemble",
        vision: "Vision stratégique",
      },
      intro: { title: "Valeur de l’IA — Au-delà de la vitesse de code", sub: "Equity IT · transformation 2027", coding: "code", team: "ÉQUIPE IT" },
      pillars: {
        eng: "Ingénierie & Livraison",
        infra: "Infrastructure & Plateforme",
        gov: "Bureaucratie & Gouvernance",
        inv: "Investigation & Support",
      },
      groups: { core: "Infrastructure socle", app: "Infrastructure applicative" },
      activities: {
        analyse: "Analyse & Conception", build: "Développement & Tests", secure: "Sécurité & Remédiation", run: "Run & Maintenance", modernize: "Modernisation",
        servers: "Exploitation serveurs", os: "Systèmes d’exploitation", patching: "Patchs & montées de version", network: "Réseau", compute: "Calcul & stockage",
        buildinfra: "Infrastructure de build", cicd: "Pipelines CI/CD", deploy: "Déploiement logiciel", envconfig: "Configuration d’env.", testenv: "Environnements de test", microdeps: "Dépendances microservices",
        procurement: "Achats", hwreq: "Demandes matériel & services", infrareq: "Demandes d’infrastructure", committees: "Comités projet", itsvc: "IT SVC", steering: "Gouvernance & pilotage", approvals: "Circuits d’approbation", budget: "Validation budgétaire", hiring: "Recrutement",
        investigate: "Investiguer", diagnose: "Diagnostiquer", support: "Supporter", respond: "Répondre", incidents: "Incidents de production", trading: "Enquêtes trading & ordres", logcode: "Analyse logs & code", rca: "Analyse de cause racine", dataaccess: "Accès aux données", qa: "Q&R techniques & métier", unplanned: "Activités non planifiées",
      },
      codingHere: "le code est ici",
      capabilities: {
        assistants: "Assistants IA", agents: "Agents spécialisés", orchestration: "Orchestration d’agents", mcp: "Serveurs MCP & outils",
        bizContext: "Contexte métier", techContext: "Contexte technique", skills: "Skills réutilisables", workflow: "Automatisation",
      },
      aiLayer: "COUCHE D’ACTIVATION IA",
      statusTitle: "COUVERTURE IA",
      statuses: {
        operational: "Déjà opérationnel", emerging: "Émergent / en cours", opportunity: "Opportunité identifiée",
        restricted: "Restreint aujourd’hui", notAssessed: "Pas encore évalué",
      },
      prodLock: "Agents en production : non activés dans notre configuration actuelle",
      lifecycle: {
        stages: {
          demand: "Demande métier", analysis: "Analyse", codeLog: "Analyse code & logs", design: "Conception & planning", dev: "Développement",
          review: "Revue de code", testing: "Tests", security: "Sécurité & remédiation", validation: "Validation", deployment: "Déploiement", production: "Production",
        },
        documentation: "DOCUMENTATION — continue, tout au long du cycle",
        ongoingTitle: "APRÈS LA MISE EN PRODUCTION",
        ongoing: { postprod: "Contrôles post-prod", monitoring: "Supervision", run: "Run", maintenance: "Maintenance", refactoring: "Refactoring périodique", modernization: "Modernisation" },
        rows: { today: "Aujourd’hui", codingOnly: "IA sur le code seul", aiEnabled: "IA sur tout le cycle" },
        kinds: { human: "Effort humain actif", auto: "Exécution automatisée", machine: "Temps machine", wait: "Temps d’attente" },
        elapsed: "écoulés", effort: "jours-homme d’effort humain",
        days: "j",
        codingGain: "Temps de code −{a} %  →  délai de livraison −{b} % seulement",
        requirement: "REQ",
      },
      phases: { design: "Analyse & Conception", dev: "Développement", wait: "Attente", review: "Revue", test: "Tests", valid: "Validation", deploy: "Déploiement" },
      investigation: {
        requests: ["Incident de production", "Question trading", "Enquête sur un ordre", "Question technique", "Demande de données", "Analyse de logs", "Cause racine", "Q&R métier"],
        engineers: ["Ingénieur", "Ingénieur", "Ingénieur"],
        systems: ["Code source", "Logs applicatifs", "KDB", "Supervision", "Docs techniques", "Données & contexte métier"],
        interrupt: "interrompu",
        switches: "changements de contexte",
        assistant: "ASSISTANT INVESTIGATION & Q&R",
        mcp: "OUTILS MCP AUTORISÉS",
        readOnly: "les règles d’accès à la production s’appliquent",
        flow: ["Demande entrante", "Enrichissement du contexte", "Agent d’investigation", "Outils MCP & données", "Collecte de preuves", "Diagnostic", "Validation humaine", "Réponse"],
        reduce: ["Recherche manuelle d’information", "Changements de contexte", "Effort de diagnostic", "Temps d’investigation", "Dépendance aux experts"],
        reduceTitle: "RÉDUCTION POTENTIELLE",
        capacityTitle: "CAPACITÉ D’INGÉNIERIE",
        planned: "Travail planifié",
        unplanned: "Non planifié",
        released: "Capacité libérée",
        reinvest: ["Développement planifié", "Projets métier", "Modernisation", "Transformation plateforme"],
      },
      governance: {
        processesTitle: "LES PROCESSUS QUI CONSOMMENT LA CAPACITÉ IT",
        processes: ["Achats", "Demandes matériel & services", "Demandes d’infrastructure", "Comités projet", "IT SVC", "Gouvernance & pilotage", "Validations budgétaires", "Recrutement", "Cycles d’approbation"],
        manual: ["Collecter l’information", "Préparer les documents", "Remplir les demandes", "Coordonner les parties", "Attendre les décisions"],
        rows: { today: "Aujourd’hui", assisted: "Assisté par l’IA", redesign: "+ refonte du processus" },
        effort: "Effort administratif",
        waiting: "Attente organisationnelle",
        queue: "FILE D’APPROBATION",
        aiHelps: ["Préparation de documents", "Génération de demandes", "Collecte d’information", "Enrichissement du contexte", "Reporting de gouvernance", "Preuves de conformité", "Coordination"],
        redesignHelps: ["Revues en parallèle", "Modèles pré-approuvés", "Seuils de décision clairs"],
        controls: "Les contrôles obligatoires et les responsabilités d’approbation sont conservés",
        days: "j",
      },
      infra: {
        source: "ÉQUIPES AUGMENTÉES PAR L’IA",
        sourceSub: "production d’ingénierie",
        stations: ["Build & CI/CD", "Environnements de test & non-régression", "Validation", "Déploiement", "Production"],
        core: "INFRASTRUCTURE SOCLE  ·  serveurs · OS · réseau · calcul & stockage",
        app: "INFRASTRUCTURE APPLICATIVE  ·  CI/CD · environnements · microservices",
        queue: "en attente",
        rateIn: "production",
        capacity: "capacité",
        perSec: "/s",
        brute: "La force brute ne peut pas tester tous les scénarios",
        bottleneck: "LE GOULET SE DÉPLACE EN AVAL",
        levers: ["Infrastructure de test scalable", "Sélection intelligente des tests", "Analyse d’impact assistée par l’IA", "Exécution parallèle", "Environnements à la demande", "Virtualisation des microservices", "Modernisation de l’infrastructure", "Déploiements automatisés"],
      },
      twoDims: {
        title: "Les deux dimensions de la valeur de l’IA",
        subtitle: "Produire plus. Livrer plus vite.",
        today: "AUJOURD’HUI",
        ai: "AVEC L’IA",
        demand: "Demande métier",
        production: "Production",
        days: "jours",
        elapsed: "jours ouvrés écoulés",
        saved: "{n} jours gagnés",
        effort: "effort humain",
        personDays: "jours-homme",
        upper: "COMPRESSION DU TIME TO MARKET",
        lower: "EXPANSION DE LA PRODUCTIVITÉ",
        team: "ÉQUIPE IT",
        current: "Périmètre métier actuel",
        expanded: "Périmètre métier élargi",
        leverage: "Effet de levier de l’IA",
        sectors: { clients: "Clients", markets: "Actions & marchés", projects: "Projets", services: "Services" },
        same: "même équipe, même taille",
        final: "Produire plus. Livrer plus vite.",
        finalSub: "Même capacité d’ingénierie. Périmètre métier élargi. Plus de valeur métier.",
        note: "Chiffres illustratifs. Jours écoulés gagnés ≠ effort humain économisé. Aucune dimension n’entraîne automatiquement l’autre.",
      },
      levels: {
        items: [
          { title: "Activation de l’IA", q: "Quelles capacités rendons-nous disponibles ?", list: ["Assistants", "Agents", "MCP", "Contexte métier", "Contexte technique", "Skills", "Outillage"] },
          { title: "Transformation de l’IT", q: "Comment changeons-nous notre façon de travailler ?", list: ["Couverture des workflows", "Adoption", "Automatisation", "Capacités réutilisables", "Patterns standardisés", "Industrialisation", "Passage à l’échelle"] },
          { title: "Réalisation de la valeur", q: "Quels résultats mesurables produisons-nous ?", list: ["Livraison plus rapide", "Productivité accrue", "Qualité améliorée", "Fiabilité renforcée", "Maintenabilité améliorée", "Capacités métier élargies"] },
        ],
        level: "NIVEAU",
        gap1: "outils déployés ≠ workflows transformés",
        gap2: "workflows transformés ≠ valeur produite",
        tags: ["CATALYSEUR", "PROCESSUS", "RÉSULTAT"],
      },
      maturity: {
        question: "Comment mesurer les progrès réels de la transformation, chiffres à l’appui ?",
        dims: {
          speed: "Vitesse", productivity: "Productivité", quality: "Qualité", reliability: "Fiabilité & Maintenabilité",
          adoption: "Adoption de l’IA", scale: "Passage à l’échelle & Industrialisation", cost: "Efficience des coûts",
        },
        kinds: { leading: "Indicateur avancé", operational: "Résultat opérationnel", business: "Résultat métier", guardrail: "Garde-fou qualité / risque" },
        metrics: {
          leadTime: "Délai de livraison", waitTime: "Temps d’attente", deployTime: "Temps de déploiement", invResponse: "Délai de réponse aux investigations",
          outputPerDay: "Production comparable par jour-homme", effortPerDeliverable: "Effort par livrable", invEffort: "Effort d’investigation", capacityReleased: "Capacité libérée",
          regressions: "Régressions", escaped: "Défauts échappés", cfr: "Taux d’échec des changements", incidents: "Incidents de production",
          availability: "Disponibilité du service", recovery: "Temps de rétablissement", techDebt: "Dette technique", recurring: "Problèmes récurrents", maintainability: "Indicateurs de maintenabilité",
          sustainedUsage: "Usage actif et durable", workflowCoverage: "Couverture des workflows", penetration: "Pénétration des activités assistées",
          reusableAgents: "Capacités d’agents réutilisables", mcpCoverage: "Couverture MCP", patterns: "Patterns standardisés", prodReadiness: "Maturité production", infraScale: "Scalabilité de l’infra", automatedWorkflows: "Workflows automatisés",
          costPerOutcome: "Coût par résultat réussi", modelConsumption: "Consommation des modèles", infraCost: "Coûts d’infrastructure",
        },
        tbm: "à mesurer",
        noScore: "Pas de score de maturité composite sans méthodologie validée",
        legendTitle: "TYPES D’INDICATEURS",
        prime: "PRINCIPES DE CONCEPTION · PATTERNS · OUTILLAGE RÉUTILISABLE — focus Prime",
        primeAreas: ["Workflows UI", "Intégration des systèmes", "Architecture applicative", "Capacités d’ingénierie communes"],
      },
      teams: { cash: "Cash Equity", prime: "Prime", dec: "DEC", asset: "Asset Servicing" },
      matrix: {
        x: "Gain de productivité (%)",
        y: "Réduction du délai de livraison (%)",
        quadrants: { tl: "Optimisation des processus", tr: "Transformation complète", bl: "Impact limité", br: "Capacité libérée" },
        prod: "productivité", lead: "délai",
        notes: ["Chaque équipe vs sa propre base", "Charge de travail comparable", "Pas un classement", "Marqueurs égaux : pas de pondération"],
        constraint: "forte productivité, livraison encore contrainte par les tests, l’infra ou l’organisation",
      },
      journey: {
        quarters: { base: "Base", q1: "T1", q2: "T2", q3: "T3", q4: "T4" },
        styles: { illustrative: "Scénario illustratif", actual: "Mesure réelle", target: "Cible future" },
        loop: ["Mesurer", "Identifier les goulets", "Transformer", "Mesurer à nouveau"],
      },
      together: {
        center: "CADRE DE TRANSFORMATION COMMUN",
        steps: ["Recueillir les points de vue", "Comprendre les approches", "Comparer les cadres", "Collecter les données", "Éprouver hypothèses & chiffres", "Établir les bases", "Définir des métriques utiles", "Identifier les capacités réutilisables", "S’accorder sur les objectifs", "Recueillir les retours en continu"],
        tag: "Une base de discussion, pas une évaluation figée",
      },
      vision: {
        connect: ["Assistants IA", "Agents", "MCP", "Contexte métier & technique", "Patterns réutilisables", "Workflows automatisés"],
        outcomes: ["Livraison plus rapide", "Productivité accrue", "Qualité durable", "Valeur métier scalable"],
        y2026: "2026 — Adoption de l’IA",
        y2027: "2027 — Transformation de l’IT par l’IA",
        final: "L’IA n’est pas qu’un accélérateur de productivité. C’est un multiplicateur potentiel de capacité métier.",
        finalSub: "Même capacité d’ingénierie. Périmètre métier élargi. Livraison plus rapide.",
      },
      cap: {
        s1: "Le code n’est qu’une partie du modèle opérationnel de l’IT.",
        s2a: "L’IA arrive d’abord là où l’on code…",
        s2b: "La valeur de l’IA se cherche dans tout l’écosystème IT, pas seulement dans le développement.",
        s3a: "Temps de code −{a} %… mais délai de livraison −{b} % seulement.",
        s3b: "Améliorer une activité n’optimise pas forcément toute la chaîne de livraison.",
        s4a: "Chaque interruption coûte un changement de contexte, et une chasse à l’information.",
        s4b: "L’IA peut libérer de la capacité en transformant l’activité non planifiée, pas seulement le développement.",
        s5a: "L’IA réduit l’effort. La file d’attente, elle, reste là.",
        s5b: "Les gains de productivité ne se traduiront pas en livraison plus rapide sans traiter les goulets administratifs et organisationnels.",
        s6a: "Plus de production, même capacité de test : la file se déplace en aval.",
        s6b: "La transformation exige que tout l’écosystème de livraison passe à l’échelle, pas seulement les équipes.",
        s8: "L’adoption est le catalyseur. La transformation est le processus. La valeur est le résultat.",
        s9: "Mesurer la progression globale de la transformation, pas seulement l’usage de l’IA.",
        s10a: "Certaines équipes gagnent en productivité, mais restent contraintes par les tests, l’infra ou l’organisation.",
        s10b: "Des résultats différents selon les équipes, un cadre de mesure commun.",
        s11: "Suivre les trajectoires de transformation tout au long de 2027, pas des métriques d’adoption isolées.",
        s12: "Un cadre construit avec les équipes, pas imposé aux équipes.",
      },
      narration: {
        ecosystem: "Quand on parle d’IA dans l’IT, on imagine un ingénieur qui code plus vite. Prenons du recul : cet ingénieur fait partie d’une équipe, au cœur d’un écosystème entier. Ingénierie et livraison, infrastructure et plateforme, bureaucratie et gouvernance, investigation et support, tous reliés. Le code n’est qu’une partie du modèle opérationnel.",
        ai: "L’IA n’est pas l’outil d’une seule activité : c’est une couche qui traverse les quatre piliers. Assistants, agents spécialisés, orchestration, serveurs MCP, contexte métier et technique, skills réutilisables, automatisation. Elle a commencé par le code ; elle s’étend à l’analyse, aux tests, à l’infrastructure, à l’investigation, à la gouvernance et à la maintenance. Le statut de couverture est un modèle à compléter ensemble, et les agents ne sont pas activés en production aujourd’hui.",
        lifecycle: "Zoomons sur la livraison. Une demande traverse onze étapes avant la production, avec de la documentation tout du long et des responsabilités ensuite. Si l’IA rend le code 60 % plus rapide et que rien d’autre ne change, 18 jours deviennent 15 : seulement 17 % de mieux. Quand l’IA aide l’analyse, la revue, les tests, la sécurité et le déploiement, la même livraison prend 11 jours.",
        investigation: "Une grande part de notre capacité part dans le non planifié : incidents, questions trading, enquêtes sur des ordres, demandes de données. Chacune interrompt un ingénieur, qui fouille le code, les logs, KDB, la supervision et la documentation. Un assistant d’investigation, relié par des outils MCP autorisés, rassemble les preuves et propose un diagnostic ; un humain valide, et les règles d’accès à la production s’appliquent. La capacité libérée retourne au travail planifié.",
        governance: "Achats, demandes d’infrastructure, comités, budgets, recrutements : ces processus consomment un vrai temps d’ingénierie. L’IA peut préparer les documents, générer les demandes, rassembler les preuves, et l’effort manuel diminue. Mais la file d’approbation reste. Seule une refonte des processus réduit l’attente, et les contrôles obligatoires demeurent.",
        infra: "Supposons que les équipes produisent beaucoup plus. La capacité de test et d’environnements reste la même : une file d’attente se forme en aval. Le goulet est passé du développement à l’exécution, et la force brute ne peut pas tout tester. Infrastructure de test scalable, sélection intelligente, analyse d’impact, exécution parallèle, environnements à la demande : tout l’écosystème doit passer à l’échelle.",
        twoDims: "Voici le cœur du sujet : deux dimensions de valeur. Le time to market se contracte : la même livraison passe de 18 à 11 jours ouvrés, 7 jours gagnés, ce qui n’est pas la même chose que l’effort humain économisé. En parallèle, la même équipe, de taille identique, peut servir plus de clients, d’instruments et de marchés, de projets et de services. Les chiffres sont illustratifs, et aucune dimension n’entraîne l’autre automatiquement.",
        levels: "Trois niveaux. L’activation : quelles capacités fournissons-nous ? La transformation : comment changeons-nous notre façon de travailler ? La réalisation : quels résultats mesurables obtenons-nous ? Déployer des outils ne transforme pas les workflows, et transformer les workflows ne garantit pas la valeur.",
        maturity: "Comment mesurer les progrès, chiffres à l’appui ? Pas avec un seul pourcentage d’adoption. Sept dimensions : vitesse, productivité, qualité, fiabilité et maintenabilité, adoption, passage à l’échelle et coûts. Indicateurs avancés, résultats opérationnels ou métier, garde-fous. Chaque valeur est vide à dessein : elle sera remplie avec les données de chaque équipe, sans score composite tant qu’aucune méthode n’est validée.",
        matrix: "Chaque équipe se place sur deux axes : gain de productivité et réduction du délai de livraison. Avec des données illustratives, Cash Equity progresse sur les deux, Prime gagne beaucoup en productivité mais reste contrainte sur la livraison, DEC optimise surtout son processus. Ce n’est pas un classement : chaque équipe se compare à sa propre base.",
        journey: "Ce qui compte, c’est la trajectoire. Trimestre après trimestre en 2027, on voit où les équipes progressent, où les contraintes demeurent et où il faut aller plus loin. Mesurer, identifier les goulets, transformer, mesurer à nouveau.",
        together: "Ce cadre est un point de départ. Avec Cash Equity, Prime, DEC et Asset Servicing, nous allons recueillir les points de vue, comparer les approches, collecter les données, éprouver les chiffres, établir les bases et nous accorder sur les objectifs, puis continuer à recueillir les retours.",
        vision: "Retour à l’écosystème entier, désormais relié par les assistants, les agents, MCP, le contexte, des patterns réutilisables et des workflows automatisés. L’équipe garde la même taille ; son périmètre métier s’élargit. 2026 était l’année de l’adoption. 2027 sera celle de la transformation de l’IT par l’IA : un multiplicateur potentiel de capacité métier.",
      },
    },
  },
};

// Optional companion: activity tooltips (EN/FR). Keys = activity ids.
window.AI_VALUE_CONFIG.tips = {
  en: {
    build: "Coding assistants are in use today (from the brief). Every other status is a template.",
    incidents: "Production agent usage is not enabled in the current setup.",
  },
  fr: {
    build: "Les assistants de code sont utilisés aujourd’hui (d’après le brief). Les autres statuts sont un modèle.",
    incidents: "L’usage d’agents en production n’est pas activé dans la configuration actuelle.",
  },
};
