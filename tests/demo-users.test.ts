import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, DEMO_DOMAIN as ACCOUNT_DOMAIN } from "../lib/demo-account.ts";
import { DEMO_DOMAIN, DEMO_USERS, ensureDemoUsers, hashPassword, verifyPassword } from "../lib/demo-users.mjs";

test("hash hesla je ve formátu Better Auth a ověří se", async () => {
  const hash = await hashPassword("tajne-demo-heslo");
  assert.match(hash, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.equal(await verifyPassword(hash, "tajne-demo-heslo"), true);
  assert.equal(await verifyPassword(hash, "jine"), false);
  assert.equal(await verifyPassword(null, "x"), false);
});

test("hash ověří i Better Auth (@better-auth/utils)", async (t) => {
  let utils: { verifyPassword: (hash: string, password: string) => Promise<boolean> };
  try {
    utils = await import("@better-auth/utils/password");
  } catch {
    return t.skip("@better-auth/utils není nainstalované");
  }
  assert.equal(await utils.verifyPassword(await hashPassword("heslo-123"), "heslo-123"), true);
});

test("zakládají se všechny demo role i soused ze seedu", () => {
  assert.equal(DEMO_DOMAIN, ACCOUNT_DOMAIN);
  const emails = DEMO_USERS.map((u) => u.email);
  for (const account of DEMO_ACCOUNTS) {
    assert.ok(emails.includes(account.email), account.email);
    assert.equal(DEMO_USERS.find((u) => u.email === account.email)?.name, account.name, "jméno v appce = jméno demo účtu");
  }
  assert.ok(emails.includes("soused@ulozny-prostor-demo.cz"));
});

/** Falešné spojení: neon_auth jako dvě pole v paměti. */
function fakeClient() {
  const users: { id: string; email: string; verified: boolean }[] = [];
  const accounts: { id: string; userId: string; password: string }[] = [];
  let next = 0;
  const query = async (text: string, params: unknown[] = []) => {
    if (/^(BEGIN|COMMIT|ROLLBACK)|pg_advisory/.test(text.trim())) return { rows: [] };
    if (text.includes("LEFT JOIN")) {
      const user = users.find((u) => u.email === params[0]);
      if (!user) return { rows: [] };
      const account = accounts.find((a) => a.userId === user.id);
      return { rows: [{ id: user.id, verified: user.verified, account_id: account?.id ?? null, password: account?.password ?? null }] };
    }
    if (text.includes('INSERT INTO neon_auth."user"')) {
      const id = `u${next++}`;
      users.push({ id, email: String(params[1]), verified: true });
      return { rows: [{ id }] };
    }
    if (text.includes("INSERT INTO neon_auth.account")) {
      accounts.push({ id: `a${next++}`, userId: String(params[0]), password: String(params[1]) });
      return { rows: [] };
    }
    if (text.includes('UPDATE neon_auth."user"')) {
      users.find((u) => u.id === params[0])!.verified = true;
      return { rows: [] };
    }
    if (text.includes("UPDATE neon_auth.account")) {
      accounts.find((a) => a.id === params[0])!.password = String(params[1]);
      return { rows: [] };
    }
    throw new Error(`neočekávaný dotaz: ${text}`);
  };
  return { users, accounts, client: { query } as never };
}

test("ensureDemoUsers je idempotentní, ověří e-mail a srovná heslo", async () => {
  const db = fakeClient();
  const two = DEMO_USERS.slice(0, 2);
  assert.deepEqual(await ensureDemoUsers(db.client, "heslo-1", two), two.map((u) => u.email));
  assert.equal(db.users.length, 2);
  assert.equal(db.accounts.length, 2);
  assert.deepEqual(await ensureDemoUsers(db.client, "heslo-1", two), []);

  db.users[0].verified = false;
  assert.deepEqual(await ensureDemoUsers(db.client, "heslo-2", two), two.map((u) => u.email));
  assert.equal(db.users[0].verified, true);
  assert.equal(await verifyPassword(db.accounts[1].password, "heslo-2"), true);
  assert.equal(db.accounts.length, 2);
});

test("bez hesla se nic nezakládá", async () => {
  await assert.rejects(ensureDemoUsers(fakeClient().client, ""));
});
