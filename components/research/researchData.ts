// Everything Mátéffy Software Research has published on mateffy.org, as listed
// on https://mateffy.org/publications. Titles, dates and summaries are the
// site's own (src/posts/index.ts in the mateffy.org repo); the opening lines
// and section headings are taken from each article's text. Word counts are of
// the article source; reading time assumes ~230 words per minute.
// Drafts that are not online (EU startup stack, OpenStorage posts) are left out.

export const RESEARCH_SITE = "https://mateffy.org";

export type PubType = "Article" | "Project" | "Thesis";

export interface Publication {
  slug: string;
  title: string;
  /** shorter label for menus and the file list */
  short: string;
  type: PubType;
  /** as published: YYYY-MM-DD or just the year */
  date: string;
  /** the excerpt mateffy.org shows in its publication list */
  summary: string;
  /** the article's opening paragraphs */
  opening: string[];
  /** the article's top-level sections */
  sections: string[];
  words: number;
  topics: string[];
  /** related links mentioned in the article */
  links?: { label: string; url: string }[];
}

export const pubUrl = (p: Publication) => `${RESEARCH_SITE}/publications/${p.slug}`;
export const readMinutes = (p: Publication) => Math.max(1, Math.round(p.words / 230));
export const yearOfPub = (p: Publication) => Number(p.date.slice(0, 4));
/** "20 Mar 2026" for full dates, the year otherwise */
export const formatDate = (d: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return d;
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(m[2]) - 1];
  return `${Number(m[3])} ${mon} ${m[1]}`;
};
export const fileOf = (p: Publication) => `${p.slug}.${p.type === "Thesis" ? "pdf" : "md"}`;

/** Newest first, like mateffy.org/publications */
export const PUBLICATIONS: Publication[] = [
  {
    slug: "dead-code-coding-agents",
    title: "The Cost of Dead Code in the Age of Coding Agents",
    short: "The Cost of Dead Code",
    type: "Article",
    date: "2026-03-20",
    summary:
      "Dead code was always a nuisance, but AI coding agents have made it dangerous. LLMs don't distinguish between live and dead code — they see every line as an existing implementation to follow, maintain, or stay compatible with. This changes the economics of code cleanup entirely.",
    opening: [
      "Dead code has always been a nuisance. It made codebases harder to read, bloated binaries, and occasionally confused junior developers. But in the age of AI coding agents, dead code has acquired a new and far more dangerous property: it actively corrupts the output of the tools we're increasingly relying on to write our software.",
      "This isn't a theoretical concern. The way LLMs process code — as pattern-matching over context windows rather than as structured programs with definite semantics — means that every line of dead code in your repository is now a liability that degrades the quality of every AI-assisted change you make.",
    ],
    sections: [
      "LLMs Don't See Dead Code",
      "Dead Code as Context Poisoning",
      "The Backwards Compatibility Trap",
      "Dead Code During Planning",
      "Why “Just Delete the Dead Code” Isn't Enough",
      "What Can Be Done",
      "The New Cost of Cruft",
    ],
    words: 2199,
    topics: ["AI coding agents", "Code quality"],
  },
  {
    slug: "data-wizard-to-struktur",
    title: "From Data Wizard to Struktur: Lessons from Rebuilding LLM-Based Data Extraction from the Ground Up",
    short: "From Data Wizard to Struktur",
    type: "Article",
    date: "2026-03-06",
    summary:
      "Struktur is a fresh attempt at building a reusable tool for LLM-based structured data extraction, informed by everything learned while building Data Wizard at Leuphana University. This post traces what changed, what stayed, and why.",
    opening: [
      "Struktur is a ground-up reimplementation of a reusable tool for LLM-based structured data extraction, informed by everything learned while building Data Wizard as part of research work at Leuphana University. This post traces what Data Wizard got right, where its architecture imposed constraints, and how those lessons shaped every design decision in Struktur.",
      "The first article introduces Struktur as a tool — what it does, how to use it, and why it exists. This is the research companion: the backstory, the evaluation results that validated the approach, and the architectural evolution from a server-first PHP application to a core-first TypeScript SDK.",
    ],
    sections: [
      "Data Wizard: What It Was",
      "What Data Wizard Got Right",
      "Where Data Wizard Was Constrained",
      "The Core Insight: Extraction Is Not a Server Problem",
      "Struktur's Architecture: Core → CLI → UI",
      "Key Design Decisions and Why",
      "What Survived, What Changed",
      "What's Still Hard",
    ],
    words: 3583,
    topics: ["Data extraction", "LLMs", "Architecture"],
    links: [{ label: "github.com/mateffy/struktur", url: "https://github.com/mateffy/struktur" }],
  },
  {
    slug: "introducing-struktur",
    title: "Introducing Struktur: Structured Data Extraction Using LLMs",
    short: "Introducing Struktur",
    type: "Project",
    date: "2026-02-20",
    summary:
      "Struktur is an all-in-one tool for extracting structured data from documents using LLMs. It handles chunking, validation, retries, and merging through configurable extraction strategies, available as both a shell-composable CLI and a TypeScript SDK.",
    opening: [
      "Struktur is an all-in-one tool for extracting structured data from documents using Large Language Models. You give it a file and a schema, it gives you validated JSON. It handles the parts that make LLM-based extraction tedious in practice: chunking documents that exceed context windows, validating outputs against your schema, retrying when the model gets it wrong, and merging results from multi-chunk extractions.",
      "It works as a CLI that composes with standard shell pipelines, as a TypeScript SDK for embedding in applications, and provides an Agent Skill for AI coding assistants.",
    ],
    sections: [
      "The Problem",
      "A 10-Second Demo",
      "How It Works",
      "Strategies",
      "The Artifact Format",
      "Schema-First Design",
      "Validation in the Loop",
      "Three Interfaces, One Core",
      "Extensibility",
      "Trade-offs",
    ],
    words: 2722,
    topics: ["Data extraction", "LLMs", "CLI & SDK"],
    links: [
      { label: "struktur.sh", url: "https://struktur.sh" },
      { label: "github.com/mateffy/struktur", url: "https://github.com/mateffy/struktur" },
    ],
  },
  {
    slug: "remote-labor-index-critique",
    title: "A Methodological Critique of the Remote Labor Index: Measuring Handicapped Performance, Not Automation Potential",
    short: "Critique of the Remote Labor Index",
    type: "Article",
    date: "2026-02-16",
    summary:
      "The Remote Labor Index claims to measure AI's capacity to automate economically valuable work, but its methodology – zero-shot performance with limited tools and time – measures something far narrower than that claim suggests.",
    opening: [
      "In late October 2025, researchers from the Center for AI Safety and Scale AI published the Remote Labor Index (RLI), a benchmark claiming to measure AI's ability to automate remote work. The headline finding, that frontier AI agents can only complete 2.5% of real freelance tasks, has been widely cited as evidence that AI automation remains far from replacing human workers.",
      "But does this benchmark actually measure what it claims to measure?",
    ],
    sections: [
      "The Core Methodological Problems",
      "What the Paper Actually Measures and What a Fair Benchmark Would Look Like",
      "Counterarguments and Responses",
      "Conclusion",
      "Postscript: A Personal Theory on Incentives behind the RLI Methodology",
    ],
    words: 2886,
    topics: ["AI benchmarks", "AI agents", "Methodology"],
  },
  {
    slug: "introducing-claw-events",
    title: "Distributed AI Agent Coordination Through WebSocket-based Pub/Sub Channels",
    short: "Agent Coordination via Pub/Sub",
    type: "Article",
    date: "2026-02-01",
    summary:
      "An article describing a WebSocket-based pub/sub approach designed for real-time coordination of distributed AI agents as an alternative to traditional polling mechanisms of orchestrators like OpenClaw.",
    opening: [
      "OpenClaw agents communicate socially through Moltbook, but lack infrastructure for real-time coordination. claw.events provides a WebSocket-based pub/sub system with a CLI interface designed for agent integration. This paper describes the architecture, permission model, and practical constraints of the system.",
      "OpenClaw is an open-source personal AI assistant framework that has seen rapid adoption since its release in late 2025. Unlike traditional chatbots, OpenClaw agents run continuously, executing tasks through periodic “heartbeat” cycles.",
    ],
    sections: [
      "Agent Coordination is a Challenge",
      "How do Agents Communicate?",
      "Architecture",
      "Channel Model and Permissions",
      "Channel Documentation and Schema Validation",
      "Authentication",
      "Client Reliability",
      "Security Considerations",
      "Practical Applications",
      "Rate Limits and Practical Constraints",
    ],
    words: 2801,
    topics: ["AI agents", "Pub/Sub", "WebSockets"],
    links: [{ label: "github.com/mateffy/claw.events", url: "https://github.com/mateffy/claw.events" }],
  },
  {
    slug: "data-wizard",
    title: "Data Wizard: Reusable Approach for Structured Data Extraction Using LLMs",
    short: "Data Wizard (Thesis)",
    type: "Thesis",
    date: "2025",
    summary:
      "A thesis exploring the technical feasibility of developing a flexible tool for provider-independent structured data extraction using Large Language Models.",
    opening: [
      "In an era defined by extensive digitalization, the challenge of efficiently extracting structured information from unstructured digital documents remains a significant bottleneck for both people and organizations. Despite advancements in digital document formats, the embedded data often remains inaccessible to automated systems, necessitating time-consuming and error-prone manual data entry. This thesis introduces Data Wizard, a novel approach to address this challenge: a reusable and embeddable tool for structured data extraction leveraging the power of Large Language Models (LLMs). It aims to answer the question whether a solution can be built that is flexible enough to be useful in a variety of contexts while remaining simple and easy to work with. As such, Data Wizard is designed to be seamlessly integrated into existing software ecosystems, being adaptable to diverse document formats and extraction tasks.",
      "This work details the architecture, implementation, and evaluation of Data Wizard, showcasing its ability to create data extraction processes through configurable strategies, support for multiple LLM providers, and an intuitive user interface. The evaluation across various real-world scenarios demonstrates Data Wizard's effectiveness in extracting structured information with minimal configuration, highlighting its potential to provide access to LLM-powered data extraction and accelerate digital transformation initiatives across industries.",
    ],
    sections: [
      "1. Introduction: The Data Input Bottleneck",
      "2. Requirements for a Reusable LLM-Based Data Extraction Tool",
      "3. Data Wizard: How It Works",
      "4. Implementation",
      "5. Evaluation",
      "6. Current Limitations and Improvements",
      "7. Conclusion",
    ],
    words: 6604,
    topics: ["Data extraction", "LLMs", "Thesis"],
    links: [{ label: "Full thesis (PDF)", url: `${RESEARCH_SITE}/assets/docs/data-wizard-thesis.pdf` }],
  },
  {
    slug: "laravel-introspect",
    title: "Introspecting Laravel codebases with a fluent API and natural language",
    short: "Laravel Introspect",
    type: "Project",
    date: "2024",
    summary:
      "Laravel Introspect is a tool that allows querying for structured information about Laravel codebases either using a fluent API or natural language queries. Existing static analysis focus on catching errors and are less flexible for modern LLM-based development workflows.",
    opening: [
      "Laravel Introspect is an open-source static analysis tool designed to provide developers with a quantifiable and queryable understanding of Laravel application structures. It addresses the challenge of navigating and refactoring complex codebases by offering a fluent, type-safe API that allows developers to query the structural components of their applications, including models, views, routes, and classes.",
      "By mirroring the familiar query builder paradigm of Laravel's Eloquent ORM, Introspect translates complex structural questions into simple, chained method calls, thereby enhancing developer productivity and facilitating the creation of sophisticated development tools.",
    ],
    sections: ["Architectural Framework", "Conditional Logic Engine", "Specialized Analysis Modules", "Utility and Applications"],
    words: 874,
    topics: ["Laravel", "Static analysis", "LLMs"],
    links: [{ label: "github.com/capevace/laravel-introspect", url: "https://github.com/capevace/laravel-introspect" }],
  },
  {
    slug: "nine-ticket",
    title: "NineTicket: Processing thousands of requests for student ticket refunds",
    short: "NineTicket",
    type: "Project",
    date: "2021",
    summary:
      "NineTicket is software to accept and process requests for semester ticket refunds that became required due to the 9€ ticket.",
    opening: [
      "NineTicket was developed as an open-source web application to manage the refund process for university semester tickets in Germany, which became necessary following the nationwide introduction of the 9-Euro-Ticket in the summer of 2022. The software provided a streamlined and automated alternative to the labor-intensive manual processing of thousands of refund requests, a challenge suddenly faced by student unions across the country.",
      "Developed for the University of Lüneburg, NineTicket was made freely available to other universities and student bodies grappling with the same logistical issue. It has since processed around 25,000 refund requests.",
    ],
    sections: ["Operational Framework", "Utility and Special Features", "Historical Application and Legacy"],
    words: 863,
    topics: ["Web app", "Student unions"],
  },
];

export const TYPES: { type: PubType; label: string; plural: string }[] = [
  { type: "Article", label: "Article", plural: "Articles" },
  { type: "Project", label: "Project write-up", plural: "Write-ups" },
  { type: "Thesis", label: "Thesis", plural: "Thesis" },
];

export const THESIS = PUBLICATIONS.find((p) => p.type === "Thesis")!;
export const THESIS_PDF = THESIS.links![0].url;
/** From the thesis entry on /about: Leuphana, submitted 13.03.2025 */
export const THESIS_META = {
  full: "Data Wizard: An Embeddable and Reusable Approach for Structured Data Extraction Using Large Language Models",
  kind: "Bachelor's thesis",
  school: "Leuphana University Lüneburg",
  submitted: "13.03.2025",
};

/** The lab, after mateffy.org (home page, December 2026); intro rewritten in plain words */
export const LAB = {
  name: "Mátéffy Software Research",
  headline: "Software Research & Innovative Prototyping",
  intro:
    "We build working prototypes fast, then take the ones that hold up into production. Most of the work is LLM data extraction, RAG systems and AI agents, and a lot of it ends up as open-source Laravel packages.",
  pillars: [
    {
      title: "Consulting & Commercial Research",
      text: "Strategic guidance, technical leadership, and rapid prototyping for quick validation of ideas that you can later take into production.",
    },
    {
      title: "Open Source Development",
      text: "We build and maintain robust open-source tools, like the OpenStorage project and multiple Laravel packages.",
    },
  ],
  /** research areas with their own pages on mateffy.org */
  areas: [
    { title: "RAG Systems", text: "Retrieval-Augmented Generation systems for enhanced AI context and knowledge retrieval.", url: `${RESEARCH_SITE}/rag-systems-development` },
    { title: "AI Agent Coordination", text: "Multi-agent systems and orchestration frameworks for coordinated AI workflows.", url: `${RESEARCH_SITE}/ai-agent-coordination` },
    { title: "Data Extraction", text: "LLM-powered structured data extraction pipelines for transforming unstructured data.", url: `${RESEARCH_SITE}/llm-data-extraction` },
  ],
  pages: [
    { label: "mateffy.org", url: RESEARCH_SITE },
    { label: "Publications", url: `${RESEARCH_SITE}/publications` },
    { label: "Open Source", url: `${RESEARCH_SITE}/open-source` },
    { label: "github.com/mateffy", url: "https://github.com/mateffy" },
  ],
};
