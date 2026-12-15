// Demo uživatelé v Neon Auth (Managed Better Auth) vznikají sami, bez registrace:
// při produkčním buildu (scripts/seed.mjs) a jako pojistka při prvním demo přihlášení
// (app/api/auth/[...path]/route.ts). Zapisují se přímo do schématu neon_auth: uživatel
// s ověřeným e-mailem + účet „credential“ s hashem hesla ve formátu Better Auth.
// Plain JS, aby šel spustit z build skriptu i importovat z Next.js.
import { randomBytes, scrypt } from "node:crypto";

/** Doména technických e-mailů demo účtů; uživatel je nevidí ani nezadává. */
export const DEMO_DOMAIN = "@ulozny-prostor-demo.cz";

/** Všichni demo uživatelé: tři role (lib/demo-account.ts, jména musí sedět – hlídá test) a ukázkový soused z lib/demo-seed.mjs. */
export const DEMO_USERS = [
  { email: `zajemce${DEMO_DOMAIN}`, name: "Zdeněk Zájemce" },
  { email: `vlastnik${DEMO_DOMAIN}`, name: "Věra Vlastníková" },
  { email: `demo${DEMO_DOMAIN}`, name: "Dana Demová" },
  { email: `soused${DEMO_DOMAIN}`, name: "Petr Soused" },
];

// Parametry scryptu jako v Better Auth (@better-auth/utils/password).
const SCRYPT = { N: 16384, r: 16, p: 1, dkLen: 64 };

function scryptKey(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(
      password.normalize("NFKC"),
      salt,
      SCRYPT.dkLen,
      { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 128 * SCRYPT.N * SCRYPT.r * 2 },
      (error, key) => (error ? reject(error) : resolve(key.toString("hex"))),
    );
  });
}

/** Hash hesla ve formátu Better Auth: „<32 hex salt>:<128 hex klíč>“. */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${await scryptKey(password, salt)}`;
}

/** Ověří heslo proti hashi Better Auth. */
export async function verifyPassword(hash, password) {
  const [salt, key] = String(hash ?? "").split(":");
  if (!salt || !key) return false;
  return (await scryptKey(password, salt)) === key;
}

/**
 * Idempotentně založí demo uživatele (nebo opraví ověření e-mailu a heslo, když nesedí na `password`).
 * `client` je jedno spojení pg (Client nebo PoolClient), kvůli transakcím. Vrací e-maily, které změnil.
 */
export async function ensureDemoUsers(client, password, users = DEMO_USERS) {
  if (!password) throw new Error("Chybí DEMO_PASSWORD");
  const changed = [];
  for (const user of users) {
    await client.query("BEGIN");
    try {
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`demo-user:${user.email}`]);
      const found = await client.query(
        `SELECT u.id::text AS id, u."emailVerified" AS verified, a.id::text AS account_id, a.password
           FROM neon_auth."user" u
           LEFT JOIN neon_auth.account a ON a."userId" = u.id AND a."providerId" = 'credential'
          WHERE lower(u.email) = $1
          LIMIT 1`,
        [user.email],
      );
      let row = found.rows[0];
      let touched = false;
      if (!row) {
        const created = await client.query(
          `INSERT INTO neon_auth."user" (id, name, email, "emailVerified", role, "createdAt", "updatedAt")
           VALUES (gen_random_uuid(), $1, $2, true, 'user', now(), now())
           RETURNING id::text AS id`,
          [user.name, user.email],
        );
        row = { id: created.rows[0].id, verified: true, account_id: null, password: null };
        touched = true;
      } else if (!row.verified) {
        await client.query(`UPDATE neon_auth."user" SET "emailVerified" = true, "updatedAt" = now() WHERE id = $1::uuid`, [row.id]);
        touched = true;
      }
      if (!row.account_id) {
        await client.query(
          `INSERT INTO neon_auth.account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
           VALUES (gen_random_uuid(), $1::text, 'credential', $1::uuid, $2, now(), now())`,
          [row.id, await hashPassword(password)],
        );
        touched = true;
      } else if (!(await verifyPassword(row.password, password))) {
        await client.query(`UPDATE neon_auth.account SET password = $2, "updatedAt" = now() WHERE id = $1::uuid`, [
          row.account_id,
          await hashPassword(password),
        ]);
        touched = true;
      }
      await client.query("COMMIT");
      if (touched) changed.push(user.email);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
  return changed;
}
