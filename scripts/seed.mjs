// Demo účty (neon_auth) + seed.sql (fiktivní data). Běží samo při produkčním buildu (vercel-build,
// po migracích); idempotentní, jde spustit i ručně: npm run db:seed. Chyba build nezastaví –
// demo účty se v nejhorším založí při prvním demo přihlášení.
import { readFile } from "node:fs/promises";
import pg from "pg";
import { ensureDemoUsers } from "../lib/demo-users.mjs";

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log(`seed: přeskočeno (VERCEL_ENV=${process.env.VERCEL_ENV})`);
  process.exit(0);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL.replace("-pooler.", ".") });
try {
  await client.connect();
  if (process.env.DEMO_PASSWORD) {
    const changed = await ensureDemoUsers(client, process.env.DEMO_PASSWORD);
    console.log(`seed: demo účty ${changed.length ? `založeny/opraveny: ${changed.join(", ")}` : "už existují"}`);
  } else {
    console.warn("seed: chybí DEMO_PASSWORD, demo účty se nezakládají");
  }
  await client.query(await readFile(new URL("../seed.sql", import.meta.url), "utf8"));
  console.log("seed: hotovo");
} catch (error) {
  console.error("seed: selhalo (build pokračuje)", error);
} finally {
  await client.end().catch(() => {});
}
