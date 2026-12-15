// Výchozí demo data a jejich přegenerování. Plain JS, aby šel použít z build skriptu (scripts/seed.mjs)
// i ze serveru (tlačítko „Přegenerovat demo data“ v administraci, app/actions.ts).
// Data jsou vymyšlená a všechna data jsou relativní k dnešku (current_date), aby ukázka nikdy nezastarala.
import { DEMO_DOMAIN, ensureDemoUsers } from "./demo-users.mjs";

/**
 * Výchozí sada: 10 fiktivních prostorů ve 3 městech + 1 běžící rezervace, k tomu data demo účtů vlastníka
 * a zájemce. Účty zakládá ensureDemoUsers těsně předtím. Oba bloky jsou idempotentní (když data existují, nic nedělají).
 */
export const SEED_SQL = `
DO $$
DECLARE
  demo text := (SELECT id::text FROM neon_auth."user" WHERE email = 'demo@ulozny-prostor-demo.cz');
  soused text := (SELECT id::text FROM neon_auth."user" WHERE email = 'soused@ulozny-prostor-demo.cz');
  garage uuid;
BEGIN
  IF demo IS NULL OR soused IS NULL THEN
    RAISE NOTICE 'seed: chybí demo@ nebo soused@ulozny-prostor-demo.cz (DEMO_PASSWORD?), přeskočeno';
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM spaces WHERE owner_id IN (demo, soused)) THEN
    RAISE NOTICE 'seed: data už existují';
    RETURN;
  END IF;

  INSERT INTO profiles (user_id, name, email, phone) VALUES
    (demo, 'Dana Demová', 'demo@ulozny-prostor-demo.cz', '+420 600 000 001'),
    (soused, 'Petr Soused', 'soused@ulozny-prostor-demo.cz', '+420 600 000 002')
  ON CONFLICT (user_id) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone;

  INSERT INTO spaces (owner_id, type, area_m2, city, district, price_month, features, forbidden_text, description, available_from, exact_address) VALUES
    (soused, 'sklep', 6, 'Praha', 'Smíchov', 900, '["suche","uzamykatelne","elektrina"]', 'hořlaviny, potraviny', 'Suchý sklep v činžovním domě, vstup z chodby.', current_date - 14, 'Vymyšlená 12, Praha 5 (sklep č. 4)'),
    (soused, 'garaz', 18, 'Praha', 'Vršovice', 3200, '["uzamykatelne","nonstop","elektrina","prizemi"]', 'pohonné hmoty mimo nádrž', 'Garáž ve dvoře, vjezd na čip. Vejde se auto nebo hodně krabic.', current_date - 5, 'Fiktivní 3, Praha 10 (garáž 7)'),
    (demo, 'puda', 10, 'Praha', 'Žižkov', 700, '["suche","uzamykatelne"]', 'hořlaviny', 'Půdní kóje pod střechou, v létě tepleji.', current_date - 14, 'Ukázková 45, Praha 3 (kóje B)'),
    (soused, 'mistnost', 12, 'Praha', 'Karlín', 2500, '["suche","vytapene","uzamykatelne","prizemi","elektrina"]', 'zvířata, potraviny', 'Vytápěná místnost v přízemí bývalé dílny.', current_date + 17, 'Za Humny 8, Praha 8'),
    (demo, 'sklep', 4, 'Brno', 'Žabovřesky', 500, '["uzamykatelne"]', 'hořlaviny', 'Menší sklep, ideální na pneumatiky.', current_date - 14, 'Smyšlená 21, Brno'),
    (soused, 'garaz', 16, 'Brno', 'Královo Pole', 2400, '["uzamykatelne","prizemi","hlidane"]', 'nebezpečné látky', 'Garáž v hlídaném areálu.', current_date, 'Neexistující 2, Brno (garáž 12)'),
    (soused, 'venku', 15, 'Brno', 'Líšeň', 800, '["nonstop","hlidane"]', 'cokoli bez plachty', 'Kryté venkovní stání pro přívěs nebo karavan.', current_date - 14, 'Vzorová 7, Brno'),
    (demo, 'mistnost', 8, 'Plzeň', 'Slovany', 1200, '["suche","vytapene","elektrina"]', 'potraviny', 'Komora v rodinném domě, přístup po domluvě.', current_date - 14, 'Modelová 15, Plzeň'),
    (soused, 'sklep', 5, 'Plzeň', 'Bory', 450, '["uzamykatelne","suche"]', 'hořlaviny', 'Sklep ve sklepním boxu, suchý.', current_date - 14, 'Příkladová 30, Plzeň (box 3)'),
    (demo, 'puda', 20, 'Plzeň', 'Doubravka', 1000, '["suche","uzamykatelne","nonstop"]', 'hořlaviny, chemikálie', 'Velká půda v rodinném domě, vlastní vchod.', current_date + 30, 'Na Vymyšlené 9, Plzeň');

  -- Běžící rezervace: Dana má uskladněné věci v Petrově garáži ve Vršovicích.
  SELECT id INTO garage FROM spaces WHERE owner_id = soused AND district = 'Vršovice';
  INSERT INTO bookings (space_id, owner_id, renter_id, price_month, status, started_at)
    VALUES (garage, soused, demo, 3200, 'stored', current_date - 45);
  UPDATE spaces SET status = 'occupied' WHERE id = garage;
END $$;

-- Demo účty rolí (lib/demo-account.ts): vlastnik.vera (Věra Vlastníková) se dvěma inzeráty a čekající žádostí,
-- zajemce.zdenek (Zdeněk Zájemce) s jednou přijatou žádostí (rezervace „domluveno“, vidí adresu a kontakt).
-- Provozovatel (login provozovatel) je Dana Demová z prvního bloku.
-- Zájemce pak může poslat žádost o vlastníkův inzerát a vlastník ji přijmout.
DO $$
DECLARE
  soused text := (SELECT id::text FROM neon_auth."user" WHERE email = 'soused@ulozny-prostor-demo.cz');
  vlastnik text := (SELECT id::text FROM neon_auth."user" WHERE email = 'vlastnik@ulozny-prostor-demo.cz');
  zajemce text := (SELECT id::text FROM neon_auth."user" WHERE email = 'zajemce@ulozny-prostor-demo.cz');
  cellar uuid;
  target uuid;
  req uuid;
BEGIN
  IF soused IS NULL OR vlastnik IS NULL OR zajemce IS NULL THEN
    RAISE NOTICE 'seed: demo účty rolí přeskočeny – chybí soused@, vlastnik@ nebo zajemce@ulozny-prostor-demo.cz';
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM spaces WHERE owner_id = vlastnik AND exact_address LIKE 'Demonstrační 5,%') THEN
    RAISE NOTICE 'seed: data demo účtů rolí už existují';
    RETURN;
  END IF;

  INSERT INTO profiles (user_id, name, email, phone) VALUES
    (vlastnik, 'Věra Vlastníková', 'vlastnik@ulozny-prostor-demo.cz', '+420 600 000 003'),
    (zajemce, 'Zdeněk Zájemce', 'zajemce@ulozny-prostor-demo.cz', '+420 600 000 004')
  ON CONFLICT (user_id) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone;

  -- Vlastník: dva aktivní inzeráty, o sklep žádá soused.
  INSERT INTO spaces (owner_id, type, area_m2, city, district, price_month, features, forbidden_text, description, available_from, exact_address)
    VALUES (vlastnik, 'sklep', 5, 'Praha', 'Holešovice', 650, '["suche","uzamykatelne","elektrina"]', 'hořlaviny, potraviny',
      'Suchý sklep s elektřinou v domě po rekonstrukci. Vejdou se pneumatiky, kolo i pár krabic.', current_date, 'Demonstrační 5, Praha 7 (sklep č. 1)')
    RETURNING id INTO cellar;
  INSERT INTO spaces (owner_id, type, area_m2, city, district, price_month, features, forbidden_text, description, available_from, exact_address)
    VALUES (vlastnik, 'garaz', 17, 'Praha', 'Dejvice', 2900, '["uzamykatelne","nonstop","prizemi"]', 'pohonné hmoty mimo nádrž',
      'Samostatná garáž ve dvoře, přístup kdykoli. Na auto, motorku nebo nábytek při stěhování.', current_date + 7, 'Ukázková 17, Praha 6 (garáž 3)');
  INSERT INTO booking_requests (space_id, requester_id, what_text, volume_text, from_date, duration_months, message)
    VALUES (cellar, soused, '4 zimní pneumatiky a dětské kolo', 'cca 1,5 m³', current_date + 7, 6,
      'Dobrý den, hledám místo na letní gumy a kolo přes zimu. Klíč si vyzvednu, kdy se vám to hodí.');

  -- Zájemce: přijatá žádost o sousedův prostor → rezervace „domluveno“.
  SELECT id INTO target FROM spaces WHERE owner_id = soused AND status = 'active' ORDER BY created_at LIMIT 1;
  IF target IS NOT NULL THEN
    INSERT INTO booking_requests (space_id, requester_id, what_text, volume_text, from_date, duration_months, message, status)
      VALUES (target, zajemce, 'Krabice po stěhování', '10 krabic', current_date + 3, 4,
        'Dobrý den, stěhujeme se a potřebujeme na pár měsíců uložit krabice.', 'accepted')
      RETURNING id INTO req;
    INSERT INTO bookings (space_id, request_id, owner_id, renter_id, price_month, status, started_at)
      SELECT target, req, soused, zajemce, price_month, 'agreed', current_date + 3 FROM spaces WHERE id = target;
    UPDATE spaces SET status = 'occupied' WHERE id = target;
  END IF;
END $$;
`;

// Uživatelé s fiktivními daty: všechny účty na doméně demo účtů (role, ukázkový soused).
const DEMO_IDS = `
  SELECT id::text AS id FROM neon_auth."user" WHERE lower(email) LIKE '%${DEMO_DOMAIN}'
  UNION SELECT user_id FROM profiles WHERE lower(email) LIKE '%${DEMO_DOMAIN}'`;

/** Klíče fotek, které smazání demo dat odstraní z DB (aby šly smazat i z Object Storage). */
export const DEMO_PHOTO_KEYS_SQL = `
SELECT p.storage_key FROM space_photos p JOIN spaces s ON s.id = p.space_id
 WHERE s.owner_id IN (${DEMO_IDS})`;

/**
 * Smaže všechna data demo účtů: jejich inzeráty (s fotkami, žádostmi a rezervacemi), jejich žádosti,
 * rezervace, hodnocení a profily. Cizí prostor obsazený demo rezervací se vrátí mezi aktivní.
 * Účty v neon_auth zůstávají (přihlášení dál funguje); zpětná vazba a poptávky se nemažou.
 */
export const WIPE_DEMO_SQL = `
CREATE TEMP TABLE demo_ids ON COMMIT DROP AS ${DEMO_IDS};
DELETE FROM reviews WHERE author_id IN (SELECT id FROM demo_ids) OR target_id IN (SELECT id FROM demo_ids);
DELETE FROM bookings
 WHERE owner_id IN (SELECT id FROM demo_ids) OR renter_id IN (SELECT id FROM demo_ids)
    OR space_id IN (SELECT id FROM spaces WHERE owner_id IN (SELECT id FROM demo_ids));
DELETE FROM booking_requests
 WHERE requester_id IN (SELECT id FROM demo_ids)
    OR space_id IN (SELECT id FROM spaces WHERE owner_id IN (SELECT id FROM demo_ids));
DELETE FROM spaces WHERE owner_id IN (SELECT id FROM demo_ids);
UPDATE spaces SET status = 'active'
 WHERE status = 'occupied'
   AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.space_id = spaces.id AND b.status <> 'ended');
DELETE FROM profiles WHERE user_id IN (SELECT id FROM demo_ids);
`;

/**
 * Přegeneruje demo data: založí/opraví demo účty, smaže všechna jejich data a nahraje výchozí sadu znovu,
 * vše v jedné transakci. `client` je jedno spojení pg. Vrací klíče smazaných fotek (pro úklid v Object Storage).
 */
export async function resetDemoData(client, password) {
  await ensureDemoUsers(client, password);
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('demo-reset'))");
    const photos = await client.query(DEMO_PHOTO_KEYS_SQL);
    await client.query(WIPE_DEMO_SQL);
    await client.query(SEED_SQL);
    await client.query("COMMIT");
    return photos.rows.map((row) => row.storage_key);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
