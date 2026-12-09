/**
 * Demo účty pro každou roli: přihlašovací jméno = role + křestní jméno (`zajemce.zdenek`, `vlastnik.vera`,
 * provozovatel jen `provozovatel`), heslo vždy „demo“. Neon Auth chce e-mail a heslo aspoň 8 znaků, proto
 * server (app/api/auth/[...path]/route.ts) jméno přeloží na skrytý technický e-mail a heslo z env
 * `DEMO_PASSWORD`. Účty zakládá lib/demo-users.mjs samo (jméno v appce = `name`, stejné jako tam).
 * Bez importů ze serveru: soubor používá i přihlašovací formulář v prohlížeči.
 */
/** Doména technických e-mailů demo účtů (stejná v lib/demo-users.mjs, hlídá test). */
export const DEMO_DOMAIN = "@ulozny-prostor-demo.cz";
/** Heslo, které demo uživatel zadává. */
export const DEMO_LOGIN = "demo";
/** Provozovatel (administrace). */
export const DEMO_EMAIL = `demo${DEMO_DOMAIN}`;
/** Původní přihlášení `demo` / `demo` – alias provozovatele, na stránce se neukazuje. */
export const DEMO_LEGACY_LOGIN = "demo";

export const DEMO_ACCOUNTS = [
  {
    login: "zajemce.zdenek",
    /** Dřívější přihlašovací jméno; funguje dál, na stránce se neukazuje. */
    alias: "demo1",
    email: `zajemce${DEMO_DOMAIN}`,
    name: "Zdeněk Zájemce",
    label: "Zájemce Zdeněk",
    role: "Zájemce",
    description: "hledá, kam uskladnit věci; má přijatou žádost a vidí kontakty",
    start: "/moje-veci",
  },
  {
    login: "vlastnik.vera",
    alias: "demo2",
    email: `vlastnik${DEMO_DOMAIN}`,
    name: "Věra Vlastníková",
    label: "Vlastnice Věra",
    role: "Vlastník",
    description: "nabízí dva prostory a čeká na ni žádost",
    start: "/moje-prostory",
  },
  {
    login: "provozovatel",
    alias: "demo3",
    email: DEMO_EMAIL,
    name: "Dana Demová",
    label: "Provozovatelka Dana",
    role: "Provozovatel",
    description: "administrace: inzeráty, žádosti a rezervace",
    start: "/administrace",
  },
] as const;

/** Účty s fiktivními daty (demo účty, ukázkový soused) – poznají se podle domény. */
export const isDemoEmail = (email: string) => email.trim().toLowerCase().endsWith(DEMO_DOMAIN);

/** Demo účet, kterým je uživatel přihlášený, nebo undefined. */
export const demoAccountByEmail = (email: string) =>
  DEMO_ACCOUNTS.find((account) => account.email === email.trim().toLowerCase());

/** Demo účet podle přihlašovacího jména (`zajemce.zdenek`…, skryté aliasy `demoN` a `demo`), nebo undefined. */
export function demoAccountByLogin(login: string) {
  const name = login.trim().toLowerCase();
  if (name === DEMO_LEGACY_LOGIN) return DEMO_ACCOUNTS.find((a) => a.email === DEMO_EMAIL);
  return DEMO_ACCOUNTS.find((a) => a.login === name || a.alias === name);
}

/** Přihlašovací jméno demo účtu (i alias) + heslo „demo“ → e-mail demo účtu a `demoPassword`; bez `demoPassword` nebo jinak beze změny. */
export function resolveDemoLogin(email: string, password: string, demoPassword: string | undefined) {
  const account = demoAccountByLogin(email);
  if (demoPassword && account && password === DEMO_LOGIN) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}
