# Úložný prostor

**Běží na:** https://ulozny-prostor.vercel.app

P2P marketplace na úložný prostor („Airbnb na sklepy“): lidé nabízejí volný sklep, garáž nebo půdu, jiní hledají, kam uskladnit pneumatiky, krabice či kolo. Appka řeší inzerci, hledání a domluvu rezervace; platba, smlouva a klíče jsou offline mezi stranami.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres (Frankfurt) + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo), Neon Object Storage (privátní bucket, presigned URL). Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Lidé mají volný sklep, garáž nebo půdu; jiní potřebují uskladnit pneumatiky, krabice nebo kolo. Sklady k pronájmu jsou drahé a inzeráty na bazarech jsou bez důvěry.

### Pro koho
Vlastníci volného prostoru a lidé, kteří potřebují něco uskladnit.

### Co má appka dělat
- Inzerát: typ (sklep, garáž, půda, místnost, venkovní stání), plocha, město a část, cena za měsíc, 1–5 fotek, vlastnosti (suché, vytápěné, uzamykatelné, přístup nonstop, přízemí nebo výtah, elektřina, hlídané), co se nesmí skladovat, dostupné od, stav.
- Hledání: město a část, typ, plocha, cena, vlastnosti; řazení podle ceny a ceny za metr, která se počítá sama.
- Žádost je jádro: co chci uskladnit, odhad objemu, od kdy, na jak dlouho, zpráva. Vlastník přijme nebo odmítne.
- Přesná adresa a kontakty se odkryjí až po přijetí žádosti.
- Rezervace ve stavech domluveno, uskladněno, ukončeno; prostor má nejvýš jednu aktivní rezervaci a během ní je obsazený.
- Přehledy „moje prostory“ a „moje uskladněné věci“ s cenou a daty.
- Důvěra: počet úspěšných rezervací na profilu, po ukončení oboustranné hodnocení palcem a komentářem.
- Všude viditelná věta, že platbu a předání si strany domlouvají samy a provozovatel za věci neručí.

### Co záměrně není v rozsahu
- Platby a úschova peněz, smlouvy, pojištění, mapa, chat, dostupnost po dnech, AI.

### Hotovo, když
1. Vlastník zveřejní sklep s fotkami; adresa není veřejně vidět.
2. Zájemce najde prostor filtrem a pošle žádost, vlastník přijme a oběma se ukážou kontakty a adresa.
3. Rezervace projde stavy a inzerát se po ukončení vrátí mezi aktivní.
4. Přehledy ukazují měsíční cenu a historii.

### Kde je potenciál a co má prototyp ověřit
- V zahraničí ověřený model (Neighbor, Stashbee). Ekonomiku drží dlouhé pobyty: nízký odchod zákazníků a opakovaná provize bez nové akvizice.
- V Česku to vážně nikdo nedělá, ale strop je nízký. Musí to být výrazně levnější než sklady k pronájmu.
- Nejlevnější test je bez platformy: nabídnout pár vlastních prostor inzerátem a změřit zájem a cenu. Platformu stavět, až když přímý pronájem ukáže hlad.
- Před ostrým provozem je potřeba pojišťovací partner a vzorová smlouva.
- Možné rozšíření: parkování.

### Rizika a hranice
- Důvěra: co když věci zmizí nebo zvlhnou. Jeden průšvih důvěru zabije.
- Právně ošklivé případy, hlavně když nájemce nevyklidí.
- Studený start na straně nabídky.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

## Demo

Stejný popis je v appce na stránce **O tomto demu** (`/o-demu`, odkaz v horní liště a na přihlašovací stránce; `app/o-demu/page.tsx`).

**K čemu appka je:** „Airbnb na sklepy“ – lidé nabízejí volný sklep, garáž nebo půdu a jiní v nich můžou uskladnit pneumatiky, krabice nebo kolo. Appka řeší inzerci, hledání a domluvu rezervace; platbu, smlouvu a klíče si strany vyřeší samy.

**Role:** zájemce (`zajemce.zdenek`), vlastník (`vlastnik.vera`), provozovatel (`provozovatel`); heslo vždy `demo`, na přihlašovací stránce tlačítka „Vyzkoušet jako …“.

**Co opravdu funguje:** přihlášení a registrace pro pozvané; inzerát s 1–5 fotkami (opravdu se nahrají); hledání s filtry a řazením podle ceny a ceny za m²; žádost, přijetí a odmítnutí; odkrytí adresy a kontaktů až po přijetí; rezervace domluveno → uskladněno → ukončeno s obsazením prostoru; oboustranné hodnocení a počet úspěšných rezervací na profilu; přehledy „Moje prostory“ a „Moje uskladněné věci“; administrace provozovatele (jen pro čtení) s tlačítkem „Přegenerovat demo data“; zpětná vazba.

**Co je simulované nebo chybí:** všechna data jsou vymyšlená; ukázkový soused Petr Soused je jen v datech a na žádosti neodpovídá; appka neposílá e-maily ani upozornění (vlastník žádost uvidí po přihlášení); platba, smlouva, předání klíčů a pojištění jsou mimo appku; mapa, chat a dostupnost po dnech chybí.

**Ukázka za pět minut:**
1. „Vyzkoušet jako zájemce Zdeněk“ → „Moje uskladněné věci“ → otevřít rezervaci: po přijetí žádosti je vidět adresa a telefon.
2. Hledat: Praha, Garáž, řadit podle ceny za m² → inzerát Věry Vlastníkové (Dejvice) → „Mám zájem“ a poslat žádost (adresa v inzerátu není).
3. Odhlásit, „Vyzkoušet jako vlastnice Věra“ → „Moje prostory“ → přijmout Zdeňkovu žádost; prostor je obsazený.
4. V rezervaci posunout na uskladněno a ukončeno, ohodnotit palcem; inzerát je znovu aktivní.
5. „Vyzkoušet jako provozovatelka Dana“ → Administrace: přehled všeho; po ukázce „Přegenerovat demo data“.

## Jak to funguje

1. **Inzerát** (`/nabidnout`): fotky se zmenší v prohlížeči a nahrají přímo do Object Storage přes presigned URL; server uloží jen jejich klíče.
2. **Hledání** (`/`): filtry město/část (bez diakritiky), typ, plocha, max. cena, vlastnosti; řazení podle ceny a ceny za m².
3. **Žádost** (`/prostor/[id]`): „Mám zájem“ → vlastník v `/moje-prostory` přijme nebo odmítne. Přijetím vznikne rezervace, prostor je obsazený a ostatní čekající žádosti se odmítnou.
4. **Rezervace** (`/rezervace/[id]`): domluveno → uskladněno → ukončeno; po ukončení je inzerát znovu aktivní a obě strany se ohodnotí palcem.
5. **Přehledy:** `/moje-prostory` (vlastník) a `/moje-veci` (nájemce) s měsíční cenou a historií; veřejný profil `/uzivatel/[id]` s počtem úspěšných rezervací.

6. **Zpětná vazba:** tlačítko „Zpětná vazba“ vpravo dole na každé stránce (i bez přihlášení): typ, text s diktováním, nepovinně „Kdo jste“. Přiloží se adresa stránky, verze (commit), účet a role, prohlížeč, okno a poslední chyba z konzole. Ukládá se do tabulky `feedback` a s `FEEDBACK_GITHUB_TOKEN` i jako issue v `FEEDBACK_GITHUB_REPO` se štítkem `ulozny-prostor` (`app/api/feedback`, `lib/feedback.ts`). Otázky ve správnou chvíli (palec + věta, nejvýš jedna za návštěvu): po odeslání žádosti a po vložení inzerátu. Hledání bez výsledku nabídne pole „Co a kde chcete uskladnit?“ → tabulka `demands` (s městem a filtry). Odkaz `?od=jmeno` se uloží do cookie a přidá ke zpětné vazbě i poptávce.

**Soukromí:** přesná adresa a kontakty se čtou jen v `getOwnSpace` (vlastník) a `getBookingForParty` (strany rezervace) v `lib/queries.ts`; veřejné dotazy berou sloupce bez adresy. Zápisy kontrolují vlastníka nebo strany rezervace v `app/actions.ts`. Jednu aktivní rezervaci na prostor hlídá i unikátní index v DB.

## Struktura

- `app/` – stránky, server actions (`app/actions.ts`), `app/api/health`
- `lib/` – `spaces.ts` (číselníky, cena/m², filtry; čistá logika), `queries.ts` (čtení), `access.ts` (profil přihlášeného), `demo-account.ts` (demo přihlášení rolí), `demo-users.mjs` (zakládání demo účtů), `operator.ts` (kdo smí do administrace), `storage.ts` (S3), `schema.ts` (zrcadlí migrace)
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); nasazenou migraci needitovat, přidat novou
- `lib/demo-users.mjs` + `scripts/seed.mjs` + `lib/demo-seed.mjs` – demo účty v Neon Auth, 10 fiktivních prostorů ve 3 městech + 1 běžící rezervace, data demo účtů vlastníka a zájemce, vše s daty relativně k dnešku; běží samo při produkčním buildu (lokálně `npm run db:seed`)
- `tests/` – `node --test`

Vyzkoušení: na přihlašovací stránce tlačítka „Vyzkoušet jako …“, nebo ručně jméno podle role (např. `vlastnik.vera`) a heslo `demo`. Server jméno přeloží na skrytý technický e-mail demo účtu a heslo z env `DEMO_PASSWORD` (`lib/demo-account.ts`); e-maily uživatel nevidí ani nezadává. Původní `demo` / `demo` a `demo1`–`demo3` fungují dál jako skryté aliasy (na stránce nejsou).

| Přihlašovací jméno | Role | Jméno v appce | Data (`lib/demo-seed.mjs`) |
|---|---|---|---|
| `zajemce.zdenek` | zájemce | Zdeněk Zájemce | přijatá žádost (rezervace „domluveno“ s adresou a kontakty) |
| `vlastnik.vera` | vlastník | Věra Vlastníková | dva inzeráty, o sklep žádá soused |
| `provozovatel` | provozovatel | Dana Demová | `/administrace` |

**Demo účty vznikají samy**, bez registrace a ručního seedu (`lib/demo-users.mjs`): uživatel se zapíše přímo do schématu `neon_auth` (Managed Better Auth) s ověřeným e-mailem a účtem `credential` s hashem `DEMO_PASSWORD` ve formátu Better Auth (scrypt, `<salt>:<klíč>`). Děje se to (a) při produkčním buildu (`vercel-build`: migrace → `scripts/seed.mjs` → `next build`), kde se hned potom nahraje i výchozí sada z `lib/demo-seed.mjs`, a (b) jako pojistka při demo přihlášení, které selže (chybějící účet nebo změněné `DEMO_PASSWORD`). Obojí je idempotentní; chyba seedu build nezastaví.

**Přegenerovat demo data:** tlačítko v administraci (a pro provozovatele i na `/o-demu`) po potvrzení v jedné transakci smaže všechna data demo účtů (domény `@ulozny-prostor-demo.cz`: inzeráty s fotkami, žádosti, rezervace, hodnocení, profily; cizí prostor obsazený demo rezervací se uvolní), znovu zajistí demo účty všech rolí a nahraje výchozí sadu (`resetDemoData` v `lib/demo-seed.mjs`, akce `regenerateDemoData` v `app/actions.ts`). Fotky smaže i z Object Storage. Data skutečných účtů, zpětná vazba a poptávky zůstávají. Výchozí sada nesmí obsahovat testovací zbytky ani pevná data, hlídá to `tests/demo-seed.test.ts`; automatické testy běží bez databáze (falešné spojení), takže v datech nic nenechávají.

Role demo účtu je pevná (podle e-mailu), v appce se nemění. **Administrace** (`/administrace`) je jen pro čtení (kromě přegenerování demo dat): přehled uživatelů, inzerátů, žádostí a rezervací bez adres a kontaktů. Smí do ní demo provozovatel (vidí jen data demo účtů) a e-maily z env `OPERATOR_EMAILS` (vidí vše). Ostatní uživatelé, kdo zatím nic nenabízí ani nepoptává, dostanou po přihlášení ukázkový vlastní inzerát se žádostí od souseda a jednu vlastní žádost (`lib/demo-data.ts`).

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole (Postgres, Auth, Storage)
npm install
npm run db:migrate
npm run db:seed              # demo účty + fiktivní data (na Vercelu samo při buildu)
npm run dev
npm test && npm run lint && npm run build
```

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, Node 22, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.
