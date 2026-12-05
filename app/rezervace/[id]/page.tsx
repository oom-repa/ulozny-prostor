import { notFound } from "next/navigation";
import { addReview, advanceBooking } from "@/app/actions";
import { Disclaimer } from "@/components/disclaimer";
import { requireProfile } from "@/lib/access";
import { getBookingForParty } from "@/lib/queries";
import { BOOKING_STATUS, SPACE_TYPES, formatArea, formatCzk, formatDate, formatDuration, nextBookingStatus, type BookingStatus } from "@/lib/spaces";

const NEXT_LABEL: Record<BookingStatus, string> = { agreed: "", stored: "Věci jsou uskladněné", ended: "Ukončit rezervaci" };

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const data = await getBookingForParty((await params).id, profile.userId);
  if (!data) notFound();
  const { booking, space, owner, renter, request, reviews } = data;
  const next = nextBookingStatus(booking.status);
  const isOwner = booking.ownerId === profile.userId;
  const myReview = reviews.find((r) => r.authorId === profile.userId);
  const theirReview = reviews.find((r) => r.authorId !== profile.userId);

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="h1">
        Rezervace: {SPACE_TYPES[space.type]} {formatArea(space.areaM2)}, {space.city}
      </h1>

      <ol className="flex gap-2 text-sm">
        {(["agreed", "stored", "ended"] as const).map((s) => (
          <li key={s} className={`rounded-full px-3 py-1 ${s === booking.status ? "bg-emerald-700 text-white" : "bg-stone-200"}`}>
            {BOOKING_STATUS[s]}
          </li>
        ))}
      </ol>

      <div className="card grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
        <span className="text-stone-500">Přesná adresa</span>
        <b>{space.exactAddress}</b>
        <span className="text-stone-500">Měsíční cena</span>
        <span>{formatCzk(booking.priceMonth)}</span>
        <span className="text-stone-500">Od – do</span>
        <span>
          {formatDate(booking.startedAt)} – {booking.endedAt ? formatDate(booking.endedAt) : formatDuration(request?.durationMonths ?? null)}
        </span>
        {request && (
          <>
            <span className="text-stone-500">Co se skladuje</span>
            <span>
              {request.whatText}
              {request.volumeText && ` · ${request.volumeText}`}
            </span>
          </>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Contact label="Vlastník" person={owner} />
        <Contact label="Nájemce" person={renter} />
      </div>

      <Disclaimer />

      {next && (
        <form action={advanceBooking.bind(null, booking.id)}>
          <button className="btn-primary">{NEXT_LABEL[next]}</button>
        </form>
      )}

      {booking.status === "ended" && (
        <section>
          <h2 className="h2">Hodnocení</h2>
          {theirReview && (
            <p className="card mb-3">
              {isOwner ? "Nájemce" : "Vlastník"} vás hodnotil: {theirReview.thumbsUp ? "👍" : "👎"} {theirReview.comment}
            </p>
          )}
          {myReview ? (
            <p className="card">
              Vaše hodnocení: {myReview.thumbsUp ? "👍" : "👎"} {myReview.comment}
            </p>
          ) : (
            <form action={addReview.bind(null, booking.id)} className="card space-y-3">
              <p>Jak to proběhlo s {isOwner ? "nájemcem" : "vlastníkem"}?</p>
              <div className="flex gap-4 text-2xl">
                <label className="flex items-center gap-1">
                  <input type="radio" name="thumbs" value="up" required defaultChecked /> 👍
                </label>
                <label className="flex items-center gap-1">
                  <input type="radio" name="thumbs" value="down" /> 👎
                </label>
              </div>
              <textarea name="comment" rows={2} placeholder="Komentář (nepovinný)" className="input" />
              <button className="btn-primary">Odeslat hodnocení</button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

type Person = { name: string; email: string; phone: string } | null;

/** Kontakt strany rezervace – zobrazuje se jen tady, po přijetí žádosti. */
function Contact({ label, person }: { label: string; person: Person }) {
  if (!person) return null;
  return (
    <div className="card text-sm">
      <div className="text-stone-500">{label}</div>
      <div className="font-semibold">{person.name}</div>
      <a href={`mailto:${person.email}`} className="block underline">
        {person.email}
      </a>
      {person.phone ? <a href={`tel:${person.phone}`}>{person.phone}</a> : <span className="muted">telefon nevyplněn</span>}
    </div>
  );
}
