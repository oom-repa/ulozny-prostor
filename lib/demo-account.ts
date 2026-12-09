/**
 * Demo účty pro každou roli: přihlašovací jméno `demo1`…`demo3`, heslo vždy „demo“. Neon Auth chce
 * e-mail a heslo aspoň 8 znaků, proto server (app/api/auth/[...path]/route.ts) jméno přeloží na
 * skrytý technický e-mail a heslo z env `DEMO_PASSWORD`. Účty zakládá lib/demo-users.mjs samo.
 * Bez importů ze serveru: soubor používá i přihlašovací formulář v prohlížeči.
 */
/** Doména technických e-mailů demo účtů (stejná v lib/demo-users.mjs, hlídá test). */
export const DEMO_DOMAIN = "@ulozny-prostor-demo.cz";
/** Heslo, které demo uživatel zadává. */
export const DEMO_LOGIN = "demo";
/** Provozovatel (administrace). */
export const DEMO_EMAIL = `demo${DEMO_DOMAIN}`;
/** Původní přihlášení `demo` / `demo` – alias provozovatele, na stránce se už neukazuje. */
export const DEMO_LEGACY_LOGIN = "demo";

export const DEMO_ACCOUNTS = [
  {
    login: "demo1",
    email: `zajemce${DEMO_DOMAIN}`,
    role: "Zájemce",
    description: "hledá, kam uskladnit věci; má přijatou žádost a vidí kontakty",
    start: "/moje-veci",
  },
  {
    login: "demo2",
    email: `vlastnik${DEMO_DOMAIN}`,
    role: "Vlastník",
    description: "nabízí dva prostory a čeká na něj žádost",
    start: "/moje-prostory",
  },
  {
    login: "demo3",
    email: DEMO_EMAIL,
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

/** Demo účet podle přihlašovacího jména (`demo1`…, alias `demo`), nebo undefined. */
export function demoAccountByLogin(login: string) {
  const name = login.trim().toLowerCase();
  if (name === DEMO_LEGACY_LOGIN) return DEMO_ACCOUNTS.find((a) => a.email === DEMO_EMAIL);
  return DEMO_ACCOUNTS.find((a) => a.login === name);
}

/** `demoN` / `demo` + heslo „demo“ → e-mail demo účtu a `demoPassword`; bez `demoPassword` nebo jinak beze změny. */
export function resolveDemoLogin(email: string, password: string, demoPassword: string | undefined) {
  const account = demoAccountByLogin(email);
  if (demoPassword && account && password === DEMO_LOGIN) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}
