-- Fiktivní ukázková data: 10 prostorů ve 3 městech + 1 běžící rezervace, k tomu demo účty
-- vlastníka a zájemce (druhý blok). Účty demo@ (provozovatel), soused@, vlastnik@ a zajemce@ulozny-prostor-demo.cz
-- zakládá scripts/seed.mjs (lib/demo-users.mjs) těsně předtím. Běží samo při produkčním buildu; oba bloky jsou idempotentní.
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
    (soused, 'sklep', 6, 'Praha', 'Smíchov', 900, '["suche","uzamykatelne","elektrina"]', 'hořlaviny, potraviny', 'Suchý sklep v činžovním domě, vstup z chodby.', '2026-12-01', 'Vymyšlená 12, Praha 5 (sklep č. 4)'),
    (soused, 'garaz', 18, 'Praha', 'Vršovice', 3200, '["uzamykatelne","nonstop","elektrina","prizemi"]', 'pohonné hmoty mimo nádrž', 'Garáž ve dvoře, vjezd na čip. Vejde se auto nebo hodně krabic.', '2026-12-10', 'Fiktivní 3, Praha 10 (garáž 7)'),
    (demo, 'puda', 10, 'Praha', 'Žižkov', 700, '["suche","uzamykatelne"]', 'hořlaviny', 'Půdní kóje pod střechou, v létě tepleji.', '2026-12-01', 'Ukázková 45, Praha 3 (kóje B)'),
    (soused, 'mistnost', 12, 'Praha', 'Karlín', 2500, '["suche","vytapene","uzamykatelne","prizemi","elektrina"]', 'zvířata, potraviny', 'Vytápěná místnost v přízemí bývalé dílny.', '2027-01-01', 'Testovací 8, Praha 8'),
    (demo, 'sklep', 4, 'Brno', 'Žabovřesky', 500, '["uzamykatelne"]', 'hořlaviny', 'Menší sklep, ideální na pneumatiky.', '2026-12-01', 'Smyšlená 21, Brno'),
    (soused, 'garaz', 16, 'Brno', 'Královo Pole', 2400, '["uzamykatelne","prizemi","hlidane"]', 'nebezpečné látky', 'Garáž v hlídaném areálu.', '2026-12-15', 'Neexistující 2, Brno (garáž 12)'),
    (soused, 'venku', 15, 'Brno', 'Líšeň', 800, '["nonstop","hlidane"]', 'cokoli bez plachty', 'Kryté venkovní stání pro přívěs nebo karavan.', '2026-12-01', 'Vzorová 7, Brno'),
    (demo, 'mistnost', 8, 'Plzeň', 'Slovany', 1200, '["suche","vytapene","elektrina"]', 'potraviny', 'Komora v rodinném domě, přístup po domluvě.', '2026-12-01', 'Modelová 15, Plzeň'),
    (soused, 'sklep', 5, 'Plzeň', 'Bory', 450, '["uzamykatelne","suche"]', 'hořlaviny', 'Sklep ve sklepním boxu, suchý.', '2026-12-01', 'Příkladová 30, Plzeň (box 3)'),
    (demo, 'puda', 20, 'Plzeň', 'Doubravka', 1000, '["suche","uzamykatelne","nonstop"]', 'hořlaviny, chemikálie', 'Velká půda v rodinném domě, vlastní vchod.', '2027-01-15', 'Zkušební 9, Plzeň');

  -- Běžící rezervace: Dana má uskladněné věci v Petrově garáži ve Vršovicích.
  SELECT id INTO garage FROM spaces WHERE owner_id = soused AND district = 'Vršovice';
  INSERT INTO bookings (space_id, owner_id, renter_id, price_month, status, started_at)
    VALUES (garage, soused, demo, 3200, 'stored', '2026-11-01');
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
