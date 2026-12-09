/**
 * Demo účty pro každou roli, všechny s heslem „demo“. Neon Auth chce e-mail a heslo aspoň
 * 8 znaků, proto server (app/api/auth/[...path]/route.ts) přihlašovací jméno přeloží na
 * skutečný demo účet s fiktivními daty. Heslo demo účtů je jen v env `DEMO_PASSWORD`, v kódu není.
 */
export const DEMO_DOMAIN = "@ulozny-prostor-demo.cz";
export const DEMO_LOGIN = "demo";
/** Provozovatel (administrace). */
export const DEMO_EMAIL = `demo${DEMO_DOMAIN}`;

export const DEMO_ACCOUNTS = [
  {
    login: "demo-vlastnik",
    email: `vlastnik${DEMO_DOMAIN}`,
    role: "Vlastník",
    description: "nabízí dva prostory a čeká na něj žádost",
  },
  {
    login: "demo-zajemce",
    email: `zajemce${DEMO_DOMAIN}`,
    role: "Zájemce",
    description: "má přijatou žádost a vidí kontakty",
  },
  {
    login: DEMO_LOGIN,
    email: DEMO_EMAIL,
    role: "Provozovatel",
    description: "administrace: inzeráty, žádosti a rezervace",
  },
] as const;

/** Účty s fiktivními daty (demo účty, ukázkový soused) – poznají se podle domény. */
export const isDemoEmail = (email: string) => email.trim().toLowerCase().endsWith(DEMO_DOMAIN);

/** Demo účet, kterým je uživatel přihlášený, nebo undefined. */
export const demoAccountByEmail = (email: string) =>
  DEMO_ACCOUNTS.find((account) => account.email === email.trim().toLowerCase());

/** `demo-…` / `demo` → e-mail demo účtu a `demoPassword`; bez `demoPassword` nebo jinak beze změny. */
export function resolveDemoLogin(email: string, password: string, demoPassword: string | undefined) {
  const account = DEMO_ACCOUNTS.find((a) => a.login === email.trim().toLowerCase());
  if (demoPassword && account && password === DEMO_LOGIN) {
    return { email: account.email, password: demoPassword };
  }
  return { email, password };
}
