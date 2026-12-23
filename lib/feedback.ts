import { GITHUB_TIMEOUT_MS } from "./feedback-limit.ts";

// Zpětná vazba: číselníky, kontrola vstupu a text issue. Čistá logika (testy v tests/feedback.test.ts),
// zápis do DB a odeslání na GitHub dělá app/api/feedback/route.ts.

export const FEEDBACK_KINDS = { bug: "Chyba", idea: "Nápad", impression: "Dojem", question: "Odpověď na otázku" } as const;
export type FeedbackKind = keyof typeof FEEDBACK_KINDS;

/** Otázky ve správnou chvíli (klíč → text). */
export const FEEDBACK_QUESTIONS = {
  "po-zadosti": "Co by vám dodalo jistotu?",
  "po-inzeratu": "Co vás při zadávání zdrželo?",
} as const;
export type FeedbackQuestion = keyof typeof FEEDBACK_QUESTIONS;

/** Cookie s `?od=jmeno` z odkazu pro konkrétního člověka. */
export const REF_COOKIE = "od";

/** Štítek issue v repu zpětné vazby = název repa appky. */
export const APP_NAME = "ulozny-prostor";
export const DEFAULT_FEEDBACK_REPO = "oom-repa/zpetna-vazba";

export type FeedbackInput = {
  kind: FeedbackKind;
  message: string;
  question: FeedbackQuestion | null;
  thumbsUp: boolean | null;
  author: string;
  pageUrl: string;
  userAgent: string;
  viewport: string;
  consoleError: string;
};

const str = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** Vstup z prohlížeče → bezpečný objekt, nebo null (chybí text i palec). */
export function parseFeedback(body: unknown): FeedbackInput | null {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const question = typeof b.question === "string" && b.question in FEEDBACK_QUESTIONS ? (b.question as FeedbackQuestion) : null;
  const kind: FeedbackKind = question ? "question" : typeof b.kind === "string" && b.kind in FEEDBACK_KINDS ? (b.kind as FeedbackKind) : "impression";
  const thumbsUp = typeof b.thumbsUp === "boolean" ? b.thumbsUp : null;
  const message = str(b.message, 5000);
  if (!message && thumbsUp === null) return null;
  return {
    kind,
    message,
    question,
    thumbsUp,
    author: str(b.author, 200),
    pageUrl: str(b.pageUrl, 1000),
    userAgent: str(b.userAgent, 500),
    viewport: str(b.viewport, 50),
    consoleError: str(b.consoleError, 2000),
  };
}

export type FeedbackContext = { ref: string; appVersion: string; userEmail: string; userRole: string };

export function issueTitle(input: FeedbackInput) {
  const label = input.question ? FEEDBACK_QUESTIONS[input.question] : FEEDBACK_KINDS[input.kind];
  const thumb = input.thumbsUp === null ? "" : input.thumbsUp ? "👍 " : "👎 ";
  const text = input.message.split("\n")[0].slice(0, 80) || "(bez textu)";
  return `[${APP_NAME}] ${label}: ${thumb}${text}`;
}

export function issueBody(input: FeedbackInput, ctx: FeedbackContext) {
  const rows: [string, string][] = [
    ["Typ", FEEDBACK_KINDS[input.kind]],
    ...(input.question ? [["Otázka", FEEDBACK_QUESTIONS[input.question]] as [string, string]] : []),
    ...(input.thumbsUp === null ? [] : [["Palec", input.thumbsUp ? "👍 nahoru" : "👎 dolů"] as [string, string]]),
    ["Kdo", input.author || "–"],
    ["Odkaz od", ctx.ref || "–"],
    ["Stránka", input.pageUrl || "–"],
    ["Verze", ctx.appVersion || "–"],
    ["Účet", ctx.userEmail ? `${ctx.userEmail} (${ctx.userRole})` : ctx.userRole],
    ["Prohlížeč", input.userAgent || "–"],
    ["Okno", input.viewport || "–"],
  ];
  const table = ["| | |", "|---|---|", ...rows.map(([k, v]) => `| ${k} | ${v.replace(/\|/g, "\\|").replace(/\n/g, " ")} |`)].join("\n");
  const error = input.consoleError ? `\n\n**Poslední chyba z konzole**\n\n\`\`\`\n${input.consoleError}\n\`\`\`` : "";
  return `${input.message || "_(bez textu)_"}\n\n${table}${error}`;
}

/** Založí issue v soukromém repu zpětné vazby. Bez tokenu nic nedělá (vrátí null). */
export async function createFeedbackIssue(input: FeedbackInput, ctx: FeedbackContext): Promise<string | null> {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return null;
  const repo = process.env.FEEDBACK_GITHUB_REPO || DEFAULT_FEEDBACK_REPO;
  const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST",
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": APP_NAME,
    },
    body: JSON.stringify({ title: issueTitle(input), body: issueBody(input, ctx), labels: [APP_NAME] }),
  });
  if (!res.ok) {
    console.warn(`feedback: GitHub issue se nepovedlo založit (${res.status})`);
    return null;
  }
  return ((await res.json()) as { html_url?: string }).html_url ?? null;
}
