import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_PHOTO_KEYS_SQL, SEED_SQL, WIPE_DEMO_SQL, resetDemoData } from "../lib/demo-seed.mjs";
import { DEMO_DOMAIN } from "../lib/demo-users.mjs";

test("výchozí demo data nemají testovací zbytky ani pevná data", () => {
  assert.doesNotMatch(SEED_SQL, /\b(test|e2e)\b|testovac|zkušebn/i);
  assert.doesNotMatch(SEED_SQL, /'\d{4}-\d{2}-\d{2}'/, "data mají být relativní k dnešku (current_date)");
});

test("mazání se týká jen demo účtů", () => {
  for (const sql of [WIPE_DEMO_SQL, DEMO_PHOTO_KEYS_SQL]) assert.ok(sql.includes(`LIKE '%${DEMO_DOMAIN}'`));
  assert.doesNotMatch(WIPE_DEMO_SQL, /DELETE FROM (feedback|demands)|neon_auth\."user"\s*;|DELETE FROM neon_auth/);
  for (const statement of WIPE_DEMO_SQL.split(";").filter((s) => /DELETE/.test(s))) {
    assert.match(statement, /demo_ids/, statement);
  }
});

/** Falešné spojení: zaznamená dotazy, demo účty „existují“ (ensureDemoUsers nic nemění). */
function fakeClient(failOn?: string) {
  const log: string[] = [];
  const query = async (text: string) => {
    log.push(text);
    if (failOn && text === failOn) throw new Error("chyba");
    if (text.includes("LEFT JOIN")) return { rows: [{ id: "u", verified: true, account_id: null, password: null }] };
    if (text === DEMO_PHOTO_KEYS_SQL) return { rows: [{ storage_key: "u/a.jpg" }] };
    return { rows: [] };
  };
  return { log, client: { query } as never };
}

test("přegenerování smaže a nahraje data v jedné transakci", async () => {
  const db = fakeClient();
  assert.deepEqual(await resetDemoData(db.client, "heslo"), ["u/a.jpg"]);
  const tail = db.log.slice(db.log.lastIndexOf("BEGIN"));
  assert.equal(tail[0], "BEGIN");
  assert.deepEqual(tail.slice(2), [DEMO_PHOTO_KEYS_SQL, WIPE_DEMO_SQL, SEED_SQL, "COMMIT"]);
});

test("při chybě se nic nesmaže (ROLLBACK)", async () => {
  const db = fakeClient(SEED_SQL);
  await assert.rejects(resetDemoData(db.client, "heslo"));
  assert.equal(db.log.at(-1), "ROLLBACK");
  assert.ok(!db.log.includes("COMMIT") || db.log.lastIndexOf("COMMIT") < db.log.lastIndexOf("BEGIN"));
});

test("bez hesla demo účtů se nic nemaže", async () => {
  const db = fakeClient();
  await assert.rejects(resetDemoData(db.client, ""));
  assert.ok(!db.log.includes(WIPE_DEMO_SQL));
});
