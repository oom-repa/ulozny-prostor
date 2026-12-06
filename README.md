# Úložný prostor

P2P marketplace na úložný prostor („Airbnb na sklepy“): lidé nabízejí volný sklep, garáž nebo půdu, jiní hledají, kam uskladnit pneumatiky, krabice či kolo. Appka řeší inzerci, hledání a domluvu rezervace; platba, smlouva a klíče jsou offline mezi stranami. Zadání: [Trello karta](https://trello.com/c/sD3Rz5i4).

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres (Frankfurt) + Drizzle (jen query builder), Neon Auth (Managed Better Auth, e-mail + heslo), Neon Object Storage (privátní bucket, presigned URL). Hosting Vercel (`fra1`), `Dockerfile` jako záložní cesta.

## Jak to funguje

1. **Inzerát** (`/nabidnout`): fotky se zmenší v prohlížeči a nahrají přímo do Object Storage přes presigned URL; server uloží jen jejich klíče.
2. **Hledání** (`/`): filtry město/část (bez diakritiky), typ, plocha, max. cena, vlastnosti; řazení podle ceny a ceny za m².
3. **Žádost** (`/prostor/[id]`): „Mám zájem“ → vlastník v `/moje-prostory` přijme nebo odmítne. Přijetím vznikne rezervace, prostor je obsazený a ostatní čekající žádosti se odmítnou.
4. **Rezervace** (`/rezervace/[id]`): domluveno → uskladněno → ukončeno; po ukončení je inzerát znovu aktivní a obě strany se ohodnotí palcem.
5. **Přehledy:** `/moje-prostory` (vlastník) a `/moje-veci` (nájemce) s měsíční cenou a historií; veřejný profil `/uzivatel/[id]` s počtem úspěšných rezervací.

**Soukromí:** přesná adresa a kontakty se čtou jen v `getOwnSpace` (vlastník) a `getBookingForParty` (strany rezervace) v `lib/queries.ts`; veřejné dotazy berou sloupce bez adresy. Zápisy kontrolují vlastníka nebo strany rezervace v `app/actions.ts`. Jednu aktivní rezervaci na prostor hlídá i unikátní index v DB.

## Struktura

- `app/` – stránky, server actions (`app/actions.ts`), `app/api/health`
- `lib/` – `spaces.ts` (číselníky, cena/m², filtry; čistá logika), `queries.ts` (čtení), `access.ts` (profil přihlášeného), `storage.ts` (S3), `schema.ts` (zrcadlí migrace)
- `migrations/NNN_*.sql` + `scripts/migrate.mjs` – migrace (na Vercelu při produkčním buildu); nasazenou migraci needitovat, přidat novou
- `seed.sql` + `npm run db:seed` – 10 fiktivních prostorů ve 3 městech + 1 běžící rezervace
- `tests/` – `node --test`

Vyzkoušení: na přihlašovací stránce jméno `demo` a heslo `demo` – server je přeloží na demo účet `demo@ulozny-prostor-demo.cz` s fiktivními daty (`lib/demo-account.ts`), jeho heslo je v env `DEMO_PASSWORD`. Kdo zatím nic nenabízí ani nepoptává, dostane po přihlášení ukázkový vlastní inzerát se žádostí od souseda a jednu vlastní žádost (`lib/demo-data.ts`).

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole (Postgres, Auth, Storage)
npm install
npm run db:migrate
npm run dev                  # zaregistrujte demo@ a soused@ulozny-prostor-demo.cz
npm run db:seed
npm test && npm run lint && npm run build
```

Registrace jen pro e-maily nebo domény z env `ALLOWED_EMAILS` (čárkami, např. `jan@firma.cz,@mildblue.cz`; prázdné = nikdo, přihlášení existujících účtů funguje dál): `app/api/auth/[...path]` dá hezkou hlášku, skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` (`app/api/neon-auth-webhook`, `lib/neon-auth-webhook.ts`), nastavený v Neon Auth na `https://<adresa appky>/api/neon-auth-webhook`.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build`, Node 22, proměnné z `.env.example` jako *sensitive*. V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.
