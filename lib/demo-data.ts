import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

// Ukázková data pro každého uživatele: kdo zatím nic nenabízí ani nepoptává, dostane po přihlášení
// jeden vlastní fiktivní inzerát (s žádostí od ukázkového souseda) a jednu vlastní žádost o cizí prostor,
// ať „Moje prostory“ a „Moje věci“ nejsou prázdné. Idempotentní: zámek na uživatele + kontrola dat.

const DEMO_NEIGHBOUR = "soused@ulozny-prostor-demo.cz";

export async function ensureDemoData(userId: string) {
  if (await hasData(userId)) return;
  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${"demo:" + userId}))`);
    if (await hasData(userId, tx)) return;

    const space = await tx.execute<{ id: string }>(sql`
      INSERT INTO spaces (owner_id, type, area_m2, city, district, price_month, features, forbidden_text, description, exact_address)
      VALUES (${userId}, 'sklep', 5, 'Praha', 'Nusle', 600, '["suche","uzamykatelne"]', 'hořlaviny, potraviny',
        'Ukázkový inzerát: suchý sklep v cihlovém domě, vejdou se pneumatiky a pár krabic.', 'Ukázková 1, Praha 4 (sklep č. 2)')
      RETURNING id`);
    const spaceId = space.rows[0].id;

    const neighbour = await tx.execute<{ user_id: string }>(
      sql`SELECT user_id FROM profiles WHERE email = ${DEMO_NEIGHBOUR}`,
    );
    const neighbourId = neighbour.rows[0]?.user_id;
    if (!neighbourId) return;

    // Soused žádá o můj sklep (čeká na přijetí).
    await tx.execute(sql`
      INSERT INTO booking_requests (space_id, requester_id, what_text, volume_text, from_date, duration_months, message)
      VALUES (${spaceId}, ${neighbourId}, '4 letní pneumatiky', 'cca 1 m³', current_date + 7, 6,
        'Dobrý den, potřeboval bych uskladnit letní gumy přes zimu. Klíč si vyzvednu kdykoli.')`);

    // Já žádám o sousedův volný prostor.
    await tx.execute(sql`
      INSERT INTO booking_requests (space_id, requester_id, what_text, volume_text, from_date, duration_months, message)
      SELECT id, ${userId}, 'Krabice s knihami a kolo', '6 krabic + kolo', current_date + 14, NULL,
        'Dobrý den, stěhuji se a potřebuji na pár měsíců uložit krabice a kolo.'
      FROM spaces WHERE owner_id = ${neighbourId} AND status = 'active'
      ORDER BY created_at LIMIT 1`);
  });
}

type Executor = Pick<ReturnType<typeof db>, "execute">;

async function hasData(userId: string, executor: Executor = db()) {
  const result = await executor.execute(sql`
    SELECT 1 FROM spaces WHERE owner_id = ${userId}
    UNION ALL SELECT 1 FROM booking_requests WHERE requester_id = ${userId}
    UNION ALL SELECT 1 FROM bookings WHERE renter_id = ${userId}
    LIMIT 1`);
  return result.rows.length > 0;
}
