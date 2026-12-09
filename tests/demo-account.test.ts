import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, DEMO_EMAIL, demoAccountByEmail, isDemoEmail, resolveDemoLogin } from "../lib/demo-account.ts";

test("personalizované demo účty: role + křestní jméno, jeden na roli", () => {
  assert.deepEqual(
    DEMO_ACCOUNTS.map((a) => [a.login, a.role, a.name]),
    [
      ["zajemce.zdenek", "Zájemce", "Zdeněk Zájemce"],
      ["vlastnik.vera", "Vlastník", "Věra Vlastníková"],
      ["provozovatel", "Provozovatel", "Dana Demová"],
    ],
  );
  for (const a of DEMO_ACCOUNTS) assert.match(a.login, /^[a-z]+(\.[a-z]+)?$/, a.login);
  assert.deepEqual(resolveDemoLogin("zajemce.zdenek", "demo", "x"), { email: "zajemce@ulozny-prostor-demo.cz", password: "x" });
  assert.deepEqual(resolveDemoLogin(" Vlastnik.Vera ", "demo", "x"), { email: "vlastnik@ulozny-prostor-demo.cz", password: "x" });
  assert.deepEqual(resolveDemoLogin("provozovatel", "demo", "x"), { email: DEMO_EMAIL, password: "x" });
  assert.equal(demoAccountByEmail("Zajemce@ulozny-prostor-demo.cz")?.role, "Zájemce");
  assert.equal(demoAccountByEmail("jan@firma.cz"), undefined);
});

test("demo1…demo3 zůstávají skrytými aliasy", () => {
  assert.deepEqual(resolveDemoLogin("demo1", "demo", "x"), { email: "zajemce@ulozny-prostor-demo.cz", password: "x" });
  assert.deepEqual(resolveDemoLogin(" Demo2 ", "demo", "x"), { email: "vlastnik@ulozny-prostor-demo.cz", password: "x" });
  assert.deepEqual(resolveDemoLogin("demo3", "demo", "x"), { email: DEMO_EMAIL, password: "x" });
  assert.ok(!DEMO_ACCOUNTS.some((a) => /^demo\d*$/.test(a.login)), "aliasy se na stránce neukazují");
});

test("původní demo / demo zůstává aliasem provozovatele", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.deepEqual(resolveDemoLogin(" Demo ", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.ok(!DEMO_ACCOUNTS.some((a) => (a.login as string) === "demo"), "alias se na stránce neukazuje");
});

test("ostatní přihlášení i chybějící heslo demo účtu projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("demo", "spatne", "x"), { email: "demo", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo1", "spatne", "x"), { email: "demo1", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo4", "demo", "x"), { email: "demo4", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo-vlastnik", "demo", "x"), { email: "demo-vlastnik", password: "demo" });
  assert.deepEqual(resolveDemoLogin("vlastnik.vera", "spatne", "x"), { email: "vlastnik.vera", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("vlastnik", "demo", "x"), { email: "vlastnik", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo1", "demo", undefined), { email: "demo1", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
});

test("demo e-maily se poznají podle domény", () => {
  assert.equal(isDemoEmail("soused@ulozny-prostor-demo.cz"), true);
  assert.equal(isDemoEmail("jan@firma.cz"), false);
  assert.equal(isDemoEmail("jan@ulozny-prostor-demo.cz.evil.cz"), false);
});
