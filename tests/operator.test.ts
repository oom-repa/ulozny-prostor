import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, DEMO_EMAIL } from "../lib/demo-account.ts";
import { isOperatorEmail } from "../lib/operator.ts";

test("provozovatel je demo provozovatel a e-maily z OPERATOR_EMAILS", () => {
  assert.equal(isOperatorEmail(DEMO_EMAIL, undefined), true);
  assert.equal(isOperatorEmail(" Jan@Firma.cz ", "eva@firma.cz; jan@firma.cz"), true);
  assert.equal(isOperatorEmail("jan@firma.cz", ""), false);
});

test("demo vlastník ani zájemce nejsou provozovatelé", () => {
  for (const account of DEMO_ACCOUNTS.filter((a) => a.email !== DEMO_EMAIL)) {
    assert.equal(isOperatorEmail(account.email, undefined), false);
  }
});
