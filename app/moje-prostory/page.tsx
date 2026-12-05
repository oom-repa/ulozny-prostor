import Link from "next/link";
import { acceptRequest, rejectRequest } from "@/app/actions";
import { BookingList } from "@/components/booking-list";
import { SpaceCard } from "@/components/space-card";
import { UserBadge } from "@/components/user-badge";
import { requireProfile } from "@/lib/access";
import { getOwnerOverview } from "@/lib/queries";
import { SPACE_TYPES, formatArea, formatCzk, formatDate, formatDuration } from "@/lib/spaces";

export default async function MySpacesPage() {
  const profile = await requireProfile();
  const { spaces, requests, bookings } = await getOwnerOverview(profile.userId);
  const spaceById = new Map(spaces.map((s) => [s.id, s]));
  const monthly = bookings.filter((b) => b.status !== "ended").reduce((sum, b) => sum + b.priceMonth, 0);

  return (
    <div>
      <h1 className="h1">Moje prostory</h1>

      <h2 className="h2">Žádosti čekající na vás ({requests.length})</h2>
      {requests.length === 0 ? (
        <p className="muted">Žádné nové žádosti.</p>
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => {
            const space = spaceById.get(r.spaceId)!;
            return (
              <li key={r.id} className="card space-y-2">
                <div className="muted">
                  {SPACE_TYPES[space.type]} {formatArea(space.areaM2)}, {space.city} · {formatCzk(space.priceMonth)} / měs.
                </div>
                <div>
                  <b>{r.whatText}</b>
                  {r.volumeText && ` · ${r.volumeText}`} · od {formatDate(r.fromDate)} · {formatDuration(r.durationMonths)}
                </div>
                {r.message && <p className="whitespace-pre-line text-stone-700">„{r.message}“</p>}
                <div className="text-sm">
                  Zájemce: <UserBadge userId={r.requesterId} />
                </div>
                <div className="flex gap-2">
                  <form action={acceptRequest.bind(null, r.id)}>
                    <button className="btn-primary">Přijmout</button>
                  </form>
                  <form action={rejectRequest.bind(null, r.id)}>
                    <button className="btn">Odmítnout</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="h2">Rezervace</h2>
      {monthly > 0 && <p className="mb-2 text-sm">Běžící rezervace celkem: <b>{formatCzk(monthly)} / měs.</b></p>}
      <BookingList bookings={bookings} otherLabel="Nájemce" />

      <h2 className="h2">Inzeráty ({spaces.length})</h2>
      {spaces.length === 0 ? (
        <p className="muted">
          Zatím nic. <Link href="/nabidnout" className="underline">Nabídnout prostor</Link>
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {spaces.map((s) => (
            <div key={s.id} className="space-y-1">
              <SpaceCard space={s} showStatus />
              <Link href={`/moje-prostory/${s.id}`} className="text-sm text-emerald-800 underline">
                Upravit
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
