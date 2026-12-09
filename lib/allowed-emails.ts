import { DEMO_ACCOUNTS } from "./demo-account.ts";

/**
 * Smí se e-mail zaregistrovat? `list` je obsah env `ALLOWED_EMAILS`: čárkami oddělené
 * celé e-maily (`jan@firma.cz`) nebo domény začínající `@` (`@firma.cz`). Oddělovat jde
 * i středníkem (factory `env:` pro Cloud Run čárky v hodnotě nepovolí).
 * Prázdný nebo chybějící seznam = registrace pro nikoho. Demo účty (lib/demo-account.ts) smí vždy.
 */
export function isEmailAllowed(email: string, list: string | undefined): boolean {
  const address = email.trim().toLowerCase();
  if (DEMO_ACCOUNTS.some((account) => account.email === address)) return true;
  const domain = address.slice(address.lastIndexOf("@"));
  return (list ?? "")
    .split(/[,;]/)
    .map((item) => item.trim().toLowerCase())
    .some((item) => item !== "" && (item === address || (item.startsWith("@") && item === domain)));
}
