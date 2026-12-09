import assert from "node:assert/strict";
import { test } from "node:test";
import { issueBody, issueTitle, parseFeedback } from "../lib/feedback.ts";

test("zpětná vazba: bez textu i palce se neuloží, neznámý typ je dojem", () => {
  assert.equal(parseFeedback({ kind: "bug", message: "  " }), null);
  assert.equal(parseFeedback(null), null);
  assert.equal(parseFeedback({ kind: "nesmysl", message: "hezké" })?.kind, "impression");
});

test("odpověď na otázku: palec stačí, typ je question", () => {
  const f = parseFeedback({ question: "po-zadosti", thumbsUp: false });
  assert.equal(f?.kind, "question");
  assert.equal(f?.thumbsUp, false);
  assert.equal(parseFeedback({ question: "neznama", thumbsUp: true })?.question, null);
});

test("issue: titulek se štítkem appky a metadata v těle", () => {
  const f = parseFeedback({ kind: "bug", message: "Nejde odeslat žádost\ndruhý řádek", author: "Pavla", pageUrl: "https://x/prostor/1" })!;
  assert.equal(issueTitle(f), "[ulozny-prostor] Chyba: Nejde odeslat žádost");
  const body = issueBody(f, { ref: "jan", appVersion: "abc1234", userEmail: "", userRole: "nepřihlášený" });
  assert.match(body, /\| Kdo \| Pavla \|/);
  assert.match(body, /\| Odkaz od \| jan \|/);
  assert.match(body, /\| Verze \| abc1234 \|/);
});
