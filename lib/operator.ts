import { DEMO_EMAIL } from "./demo-account.ts";

/**
 * Provozovatel smí do administrace. Je to demo účet provozovatele a e-maily z env `OPERATOR_EMAILS`
 * (čárkami nebo středníky). Role se neukládá do DB, takže ji nikdo, ani demo účet, nezmění v appce.
 */
export function isOperatorEmail(email: string, list: string | undefined): boolean {
  const address = email.trim().toLowerCase();
  if (address === DEMO_EMAIL) return true;
  return (list ?? "")
    .split(/[,;]/)
    .map((item) => item.trim().toLowerCase())
    .some((item) => item !== "" && item === address);
}
