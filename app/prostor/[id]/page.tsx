import Link from "next/link";
import { notFound } from "next/navigation";
import { sendRequest } from "@/app/actions";
import { FeedbackQuestionCard } from "@/components/feedback";
import { UserBadge } from "@/components/user-badge";
import { currentUser } from "@/lib/auth";
import { getPublicSpace } from "@/lib/queries";
import { FEATURES, SPACE_STATUS, SPACE_TYPES, formatArea, formatCzk, formatDate, pricePerM2 } from "@/lib/spaces";
import { photoUrl } from "@/lib/storage";

export default async function SpacePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ novy?: string }>;
}) {
  const { id } = await params;
  const justCreated = (await searchParams).novy === "1";
  const user = await currentUser();
  const space = await getPublicSpace(id, user?.id);
  if (!space) notFound();
  const photos = await Promise.all(space.photoKeys.map(photoUrl));
  const isOwner = user?.id === space.ownerId;

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div>
        <h1 className="text-2xl font-bold">
          {SPACE_TYPES[space.type]} · {formatArea(space.areaM2)} · {space.city}
          {space.district && `, ${space.district}`}
        </h1>
        <p className="mt-1 text-xl font-bold text-emerald-800">
          {formatCzk(space.priceMonth)} / měs.{" "}
          <span className="text-base font-normal text-stone-500">
            ({formatCzk(pricePerM2(space.priceMonth, space.areaM2))} / m²)
          </span>
        </p>
        {space.status !== "active" && <p className="chip mt-2">{SPACE_STATUS[space.status]}</p>}

        {photos.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            {photos.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- krátkodobá presigned URL
              <img key={i} src={src} alt={`Fotka ${i + 1}`} className={`w-full rounded-md object-cover ${i === 0 ? "col-span-2 aspect-[16/9]" : "aspect-[4/3]"}`} />
            ))}
          </div>
        )}

        <dl className="card mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-stone-500">Dostupné od</dt>
          <dd>{formatDate(space.availableFrom)}</dd>
          <dt className="text-stone-500">Vlastnosti</dt>
          <dd className="flex flex-wrap gap-1">
            {space.features.length ? space.features.map((f) => <span key={f} className="chip">{FEATURES[f]}</span>) : "–"}
          </dd>
          <dt className="text-stone-500">Nesmí se skladovat</dt>
          <dd>{space.forbiddenText || "–"}</dd>
          <dt className="text-stone-500">Adresa</dt>
          <dd>Přesnou adresu uvidíte po přijetí vaší žádosti.</dd>
        </dl>
        {space.description && <p className="mt-4 whitespace-pre-line">{space.description}</p>}
        <p className="mt-4 text-sm">
          Nabízí: <UserBadge userId={space.ownerId} />
        </p>
      </div>

      <aside>
        {isOwner && justCreated && <FeedbackQuestionCard question="po-inzeratu" />}
        {isOwner ? (
          <div className="card space-y-2">
            <p>Toto je váš inzerát.</p>
            <Link href={`/moje-prostory/${space.id}`} className="btn">
              Upravit inzerát
            </Link>
          </div>
        ) : space.status !== "active" ? (
          <p className="card">Prostor je teď obsazený.</p>
        ) : !user ? (
          <div className="card space-y-2">
            <p>Pro odeslání žádosti se přihlaste.</p>
            <Link href="/auth/sign-in" className="btn-primary">
              Přihlásit se
            </Link>
          </div>
        ) : (
          <form action={sendRequest.bind(null, space.id)} className="card space-y-3">
            <h2 className="text-lg font-semibold">Mám zájem</h2>
            <label className="label">
              Co chcete uskladnit
              <input name="whatText" required placeholder="např. 4 zimní pneumatiky" className="input" />
            </label>
            <label className="label">
              Odhad objemu
              <input name="volumeText" placeholder="např. 1 m³, 10 krabic" className="input" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="label">
                Od kdy
                <input name="fromDate" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="input" />
              </label>
              <label className="label">
                Na jak dlouho
                <select name="durationMonths" className="input" defaultValue="6">
                  {[1, 2, 3, 6, 12, 24].map((m) => (
                    <option key={m} value={m}>
                      {m} měs.
                    </option>
                  ))}
                  <option value="0">na neurčito</option>
                </select>
              </label>
            </div>
            <label className="label">
              Zpráva vlastníkovi
              <textarea name="message" rows={3} className="input" />
            </label>
            <button className="btn-primary w-full">Odeslat žádost</button>
            <p className="muted">Kontakty a adresu si strany uvidí až po přijetí žádosti.</p>
          </form>
        )}
      </aside>
    </div>
  );
}
