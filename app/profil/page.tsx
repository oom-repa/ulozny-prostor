import Link from "next/link";
import { saveProfile } from "@/app/actions";
import { requireProfile } from "@/lib/access";
import { demoAccountByEmail } from "@/lib/demo-account";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ ulozeno?: string }> }) {
  const profile = await requireProfile();
  const saved = (await searchParams).ulozeno;
  const demo = demoAccountByEmail(profile.email);
  return (
    <div className="max-w-md">
      <h1 className="h1">Profil</h1>
      {demo && (
        <p className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Demo účet <b>{demo.login}</b> – {demo.label} ({demo.description}). Roli demo účtu nelze měnit; jinou roli
          vyzkoušíte přihlášením za jiný demo účet.
        </p>
      )}
      {saved && <p className="mb-3 rounded-md bg-emerald-50 px-3 py-2 text-emerald-900">Uloženo.</p>}
      <form action={saveProfile} className="card space-y-3">
        <label className="label">
          Jméno
          <input name="name" required defaultValue={profile.name} className="input" />
        </label>
        <label className="label">
          Telefon
          <input name="phone" type="tel" defaultValue={profile.phone} placeholder="+420…" className="input" />
        </label>
        <p className="muted">
          E-mail {profile.email} a telefon uvidí jen druhá strana přijaté rezervace.
        </p>
        <button className="btn-primary">Uložit</button>
      </form>
      <Link href={`/uzivatel/${profile.userId}`} className="mt-4 inline-block text-sm underline">
        Můj veřejný profil
      </Link>
    </div>
  );
}
