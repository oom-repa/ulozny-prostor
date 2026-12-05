import Link from "next/link";
import { BOOKING_STATUS, SPACE_TYPES, formatArea, formatCzk, formatDate, type BookingStatus, type SpaceType } from "@/lib/spaces";

type Booking = {
  id: string;
  status: BookingStatus;
  priceMonth: number;
  startedAt: string;
  endedAt: string | null;
  spaceType: SpaceType;
  areaM2: number;
  city: string;
  district: string;
  otherName: string | null;
};

/** Tabulka rezervací (běžící i historie) s měsíční cenou a daty. */
export function BookingList({ bookings, otherLabel }: { bookings: Booking[]; otherLabel: string }) {
  if (bookings.length === 0) return <p className="muted">Zatím žádné rezervace.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse bg-white text-sm">
        <thead>
          <tr className="border-b border-stone-200 text-left text-stone-500">
            <th className="p-2">Prostor</th>
            <th className="p-2">{otherLabel}</th>
            <th className="p-2">Kč / měs.</th>
            <th className="p-2">Od – do</th>
            <th className="p-2">Stav</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id} className="border-b border-stone-100">
              <td className="p-2">
                <Link href={`/rezervace/${b.id}`} className="font-medium text-emerald-800 underline">
                  {SPACE_TYPES[b.spaceType]} {formatArea(b.areaM2)}, {b.city}
                  {b.district && `, ${b.district}`}
                </Link>
              </td>
              <td className="p-2">{b.otherName}</td>
              <td className="p-2">{formatCzk(b.priceMonth)}</td>
              <td className="p-2">
                {formatDate(b.startedAt)} – {b.endedAt ? formatDate(b.endedAt) : "…"}
              </td>
              <td className="p-2">
                <span className="chip">{BOOKING_STATUS[b.status]}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
