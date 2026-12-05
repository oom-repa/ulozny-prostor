-- Fiktivní ukázková data: 10 prostorů ve 3 městech + 1 běžící rezervace.
-- Předpoklad: v appce jsou zaregistrované účty demo@ulozny-prostor-demo.cz (nájemce i vlastník)
-- a soused@ulozny-prostor-demo.cz. Spouští se jednou: npm run db:seed (nebo Neon SQL editor).
DO $$
DECLARE
  demo text := (SELECT id::text FROM neon_auth."user" WHERE email = 'demo@ulozny-prostor-demo.cz');
  soused text := (SELECT id::text FROM neon_auth."user" WHERE email = 'soused@ulozny-prostor-demo.cz');
  garage uuid;
BEGIN
  IF demo IS NULL OR soused IS NULL THEN
    RAISE EXCEPTION 'Nejdřív zaregistrujte demo@ a soused@ulozny-prostor-demo.cz';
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
