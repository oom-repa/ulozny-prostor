import { eq } from "drizzle-orm";
import { currentUser, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { demoAccountByEmail } from "@/lib/demo-account";
import { ensureDemoData } from "@/lib/demo-data";
import { profiles } from "@/lib/schema";

// Profil vzniká sám při první návštěvě přihlášeného uživatele (jméno a e-mail z registrace).
// Telefon si doplní na stránce Profil; kontakty vidí jen druhá strana přijaté rezervace.

async function ensureProfile(user: { id: string; name: string; email: string }) {
  const profile = await ensureProfileRow(user);
  // Novému uživateli ukázkový inzerát a žádosti; demo účty rolí mají vlastní data z lib/demo-seed.mjs.
  if (!demoAccountByEmail(user.email)) await ensureDemoData(user.id);
  return profile;
}

async function ensureProfileRow(user: { id: string; name: string; email: string }) {
  const [profile] = await db().select().from(profiles).where(eq(profiles.userId, user.id));
  if (profile) return profile;
  const [created] = await db()
    .insert(profiles)
    .values({ userId: user.id, name: user.name || user.email, email: user.email })
    .onConflictDoNothing()
    .returning();
  return created ?? (await db().select().from(profiles).where(eq(profiles.userId, user.id)))[0];
}

/** Přihlášený uživatel s profilem, nebo null. */
export async function currentProfile() {
  const user = await currentUser();
  return user ? ensureProfile(user) : null;
}

/** Přihlášený uživatel s profilem; jinak vyhodí chybu (pro server actions). */
export async function requireProfile() {
  return ensureProfile(await requireUser());
}
