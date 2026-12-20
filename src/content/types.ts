// Content model shared by every page. Content lives in typed files under
// src/content so it can move to a CMS later without touching components.

export type ServiceSlug =
  | "yapay-zeka-ajanlari"
  | "is-akisi-otomasyonu"
  | "entegrasyonlar"
  | "raporlama"
  | "surec-danismanligi"
  | "web-sitesi-olusturma";

export type ScenarioSlug =
  | "satis-ve-crm"
  | "musteri-destegi"
  | "e-ticaret"
  | "operasyon-ve-raporlama";

export type Faq = {
  question: string;
  answer: string;
  /** Service or topic the question belongs to, when it is specific. */
  topic?: ServiceSlug | "genel";
};

export type FlowExample = {
  input: string;
  process: string;
  output: string;
};

export type Service = {
  slug: ServiceSlug;
  name: string;
  /** One sentence used under the page title and in meta descriptions. */
  summary: string;
  /** One concrete usage sentence for the home page index. */
  usage: string;
  /** Short input → output pair for the home index pipe. */
  pipe: { input: string; output: string };
  forWhom: string[];
  problems: string[];
  examples: FlowExample[];
  humanApproval: { intro: string; points: string[] };
  deliverables: { title: string; text: string }[];
  relatedScenarios: ScenarioSlug[];
  faqs: Faq[];
  /** Optional GEO blocks shown before the FAQ. */
  guide?: QuestionBlock[];
  /** Optional search-result title, when the target search differs from the page name. */
  seoTitle?: string;
  /** Optional search-result description (150-160 chars); falls back to summary. */
  seoDescription?: string;
};

export type ScenarioTeam = "satis" | "destek" | "e-ticaret" | "operasyon";

export type ScenarioStep = {
  name: string;
  detail: string;
};

export type Scenario = {
  slug: ScenarioSlug;
  title: string;
  team: ScenarioTeam;
  services: ServiceSlug[];
  summary: string;
  problem: string;
  trigger: string;
  /** The short chain shown in lists (prd.md §7.3 table). */
  chain: string[];
  dataFlow: ScenarioStep[];
  agentEvaluation: string;
  humanApproval: string;
  action: string;
  expected: string[];
  /** Scene description of the scenario film, read to screen readers. */
  /** Always true: there are no real case studies yet. */
  isExample: true;
};

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string; id: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "note"; title: string; text: string }
  | { type: "compare"; columns: [string, string]; rows: [string, string, string][] };

export type ArticleTopic = import("./blog-topics").BlogTopic;

export type ArticleSource = {
  name: string;
  url: string;
  /** YYYY, YYYY-MM or YYYY-MM-DD, as given by the source. */
  date: string;
};

export type Article = {
  slug: string;
  title: string;
  summary: string;
  topic: ArticleTopic;
  author: string;
  /** ISO date (YYYY-MM-DD). Every file in src/content/blog is published. */
  publishedAt: string;
  updatedAt?: string;
  /** Cover image under public/, always `/media/blog/<slug>.jpg` (1536x1024). Optional. */
  cover?: string;
  /** Computed from the word count by the loader, never stored in the file. */
  readingMinutes: number;
  body: ArticleBlock[];
  sources: ArticleSource[];
  related: string[];
  relatedServices: ServiceSlug[];
};

export type ProcessStage = {
  name: string;
  summary: string;
  whatHappens: string[];
  fromYou: string;
  deliverable: string;
};

export type TeamMember = {
  name: string;
  role: string;
  bio?: string;
  /** Public profile given by the person; feeds the visible link and Person.sameAs. */
  linkedin?: string;
};

/** A GEO block: a question heading whose first paragraph answers it directly. */
export type QuestionBlock = {
  id: string;
  question: string;
  paragraphs: string[];
  list?: string[];
  /** Numbered list when the order matters. */
  ordered?: boolean;
  /** Rendered after the list, when there is one. */
  after?: string[];
  link?: { href: string; label: string };
  source?: string;
};
