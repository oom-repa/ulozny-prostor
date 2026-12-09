import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, DEMO_EMAIL, demoAccountByEmail, isDemoEmail, resolveDemoLogin } from "../lib/demo-account.ts";

test("demo / demo se přeloží na demo účet provozovatele", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.deepEqual(resolveDemoLogin(" Demo ", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
});

test("každá role má vlastní demo přihlášení", () => {
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => a.role),
    ["Vlastník", "Zájemce", "Provozovatel"],
  );
  assert.deepEqual(resolveDemoLogin("demo-vlastnik", "demo", "x"), { email: "vlastnik@ulozny-prostor-demo.cz", password: "x" });
  assert.deepEqual(resolveDemoLogin("demo-zajemce", "demo", "x"), { email: "zajemce@ulozny-prostor-demo.cz", password: "x" });
  assert.equal(demoAccountByEmail("Zajemce@ulozny-prostor-demo.cz")?.role, "Zájemce");
  assert.equal(demoAccountByEmail("jan@firma.cz"), undefined);
});

test("ostatní přihlášení i chybějící heslo demo účtu projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("demo", "spatne", "x"), { email: "demo", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo-vlastnik", "spatne", "x"), { email: "demo-vlastnik", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", undefined), { email: "demo", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
});

test("demo e-maily se poznají podle domény", () => {
  assert.equal(isDemoEmail("soused@ulozny-prostor-demo.cz"), true);
  assert.equal(isDemoEmail("jan@firma.cz"), false);
  assert.equal(isDemoEmail("jan@ulozny-prostor-demo.cz.evil.cz"), false);
});
