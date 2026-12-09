import Link from "next/link";
import { BookingList } from "@/components/booking-list";
import { FeedbackQuestionCard } from "@/components/feedback";
import { requireProfile } from "@/lib/access";
import { getRenterOverview } from "@/lib/queries";
import { REQUEST_STATUS, SPACE_TYPES, formatArea, formatCzk, formatDate, formatDuration } from "@/lib/spaces";

export default async function MyThingsPage({ searchParams }: { searchParams: Promise<{ odeslano?: string }> }) {
  const profile = await requireProfile();
  const { requests, bookings } = await getRenterOverview(profile.userId);
  const sent = (await searchParams).odeslano;
  const monthly = bookings.filter((b) => b.status !== "ended").reduce((sum, b) => sum + b.priceMonth, 0);

  return (
    <div>
      <h1 className="h1">Moje uskladněné věci</h1>
      {sent && <p className="mb-4 rounded-md bg-emerald-50 px-3 py-2 text-emerald-900">Žádost odeslána. Vlastník ji teď přijme, nebo odmítne.</p>}
      {sent && <FeedbackQuestionCard question="po-zadosti" />}

      <h2 className="h2">Rezervace</h2>
      {monthly > 0 && <p className="mb-2 text-sm">Platíte celkem: <b>{formatCzk(monthly)} / měs.</b></p>}
      <BookingList bookings={bookings} otherLabel="Vlastník" />

      <h2 className="h2">Moje žádosti</h2>
      {requests.length === 0 ? (
        <p className="muted">
          Zatím žádné. <Link href="/" className="underline">Najít prostor</Link>
        </p>
      ) : (
        <ul className="space-y-2">
          {requests.map((r) => (
            <li key={r.id} className="card flex flex-wrap items-baseline justify-between gap-2">
              <span>
                <Link href={`/prostor/${r.spaceId}`} className="font-medium text-emerald-800 underline">
                  {SPACE_TYPES[r.spaceType]} {formatArea(r.areaM2)}, {r.city}
                  {r.district && `, ${r.district}`}
                </Link>{" "}
                · {formatCzk(r.priceMonth)} / měs.
                <span className="block muted">
                  {r.whatText} · od {formatDate(r.fromDate)} · {formatDuration(r.durationMonths)}
                </span>
              </span>
              <span className="chip">{REQUEST_STATUS[r.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
