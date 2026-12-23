import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEMO_EMAIL } from "@/lib/demo-account";
import { REF_COOKIE, createFeedbackIssue, parseFeedback } from "@/lib/feedback";
import { feedback } from "@/lib/schema";
import { takeFeedbackSlot } from "@/lib/feedback-limit";

// Zpětná vazba z tlačítka a z otázek ve správnou chvíli. Funguje i bez přihlášení.
// Uloží se do tabulky feedback a s tokenem FEEDBACK_GITHUB_TOKEN i jako issue v repu zpětné vazby
// (token zůstává na serveru, do prohlížeče se nikdy nedostane).
export async function POST(request: Request) {
  const input = parseFeedback(await request.json().catch(() => null));
  if (!input) return Response.json({ ok: false, error: "Napište prosím pár slov." }, { status: 400 });

  const user = await currentUser().catch(() => null);
  const limited = await takeFeedbackSlot(db(), request.headers, user?.id);
  if (limited) return Response.json({ ok: false, error: limited }, { status: 429 });
  const ctx = {
    ref: decodeURIComponent((await cookies()).get(REF_COOKIE)?.value ?? "").slice(0, 100),
    appVersion: (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "dev",
    userEmail: user?.email ?? "",
    userRole: !user ? "nepřihlášený" : user.email === DEMO_EMAIL ? "demo účet" : "přihlášený",
  };

  const [row] = await db()
    .insert(feedback)
    .values({ ...input, ...ctx, userId: user?.id ?? null })
    .returning({ id: feedback.id });

  try {
    const issueUrl = await createFeedbackIssue(input, ctx);
    if (issueUrl) await db().update(feedback).set({ githubIssueUrl: issueUrl }).where(eq(feedback.id, row.id));
  } catch (error) {
    console.warn("feedback: odeslání na GitHub selhalo", error); // v DB je uloženo, to stačí
  }
  return Response.json({ ok: true });
}
