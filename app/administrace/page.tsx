import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/access";
import { RegenerateDemoButton } from "@/components/regenerate-demo-button";
import { DEMO_EMAIL } from "@/lib/demo-account";
import { isOperatorEmail } from "@/lib/operator";
import { getAdminOverview } from "@/lib/queries";
import {
  BOOKING_STATUS,
  REQUEST_STATUS,
  SPACE_STATUS,
  SPACE_TYPES,
  formatArea,
  formatCzk,
  formatDate,
} from "@/lib/spaces";

// Administrace jen pro čtení: provozovatel vidí, co se na platformě děje, ale nic nemění.
// Jediná akce je „Přegenerovat demo data“ (týká se jen demo účtů, app/actions.ts).
// Demo provozovatel vidí jen fiktivní data demo účtů (getAdminOverview(true)).

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ pregenerovano?: string }> }) {
  const regenerated = (await searchParams).pregenerovano === "1";
  const profile = await requireProfile();
  if (!isOperatorEmail(profile.email, process.env.OPERATOR_EMAILS)) notFound();
  const demoOnly = profile.email === DEMO_EMAIL;
  const { users, spaces, requests, bookings } = await getAdminOverview(demoOnly);

  const activeBookings = bookings.filter((b) => b.status !== "ended");
  const stats = [
    ["Uživatelé", users],
    ["Aktivní inzeráty", spaces.filter((s) => s.status === "active").length],
    ["Obsazené prostory", spaces.filter((s) => s.status === "occupied").length],
    ["Čekající žádosti", requests.filter((r) => r.status === "pending").length],
    ["Běžící rezervace", activeBookings.length],
    ["Ukončené rezervace", bookings.length - activeBookings.length],
  ] as const;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="h1">Administrace</h1>
        <RegenerateDemoButton />
      </div>
      {regenerated && (
        <p className="mb-4 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          Demo data jsou přegenerovaná: výchozí ukázka s daty k dnešku, demo účty všech rolí fungují.
        </p>
      )}
      {demoOnly && (
        <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Demo provozovatele: vidíte jen fiktivní data demo účtů. Administrace je jen pro čtení; „Přegenerovat demo data“ vrátí demo do výchozího stavu.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(([label, value]) => (
          <div key={label} className="card">
            <div className="text-2xl font-bold">{value}</div>
            <div className="muted">{label}</div>
          </div>
        ))}
      </div>

      <h2 className="h2">Inzeráty ({spaces.length})</h2>
      <Table head={["Prostor", "Vlastník", "Kč / měs.", "Od", "Stav"]}>
        {spaces.map((s) => (
          <tr key={s.id} className="border-b border-stone-100">
            <td className="p-2">
              <Link href={`/prostor/${s.id}`} className="font-medium text-emerald-800 underline">
                {SPACE_TYPES[s.type]} {formatArea(s.areaM2)}, {s.city}
                {s.district && `, ${s.district}`}
              </Link>
            </td>
            <td className="p-2">{s.ownerName}</td>
            <td className="p-2">{formatCzk(s.priceMonth)}</td>
            <td className="p-2">{formatDate(s.availableFrom)}</td>
            <td className="p-2">
              <span className="chip">{SPACE_STATUS[s.status]}</span>
            </td>
          </tr>
        ))}
      </Table>

      <h2 className="h2">Žádosti ({requests.length})</h2>
      <Table head={["Prostor", "Zájemce", "Vlastník", "Co", "Odesláno", "Stav"]}>
        {requests.map((r) => (
          <tr key={r.id} className="border-b border-stone-100">
            <td className="p-2">
              {SPACE_TYPES[r.spaceType]} {formatArea(r.areaM2)}, {r.city}
            </td>
            <td className="p-2">{r.requesterName}</td>
            <td className="p-2">{r.ownerName}</td>
            <td className="p-2">{r.whatText}</td>
            <td className="p-2">{formatDate(r.createdAt.toISOString().slice(0, 10))}</td>
            <td className="p-2">
              <span className="chip">{REQUEST_STATUS[r.status]}</span>
            </td>
          </tr>
        ))}
      </Table>

      <h2 className="h2">Rezervace ({bookings.length})</h2>
      <Table head={["Prostor", "Vlastník", "Nájemce", "Kč / měs.", "Od – do", "Stav"]}>
        {bookings.map((b) => (
          <tr key={b.id} className="border-b border-stone-100">
            <td className="p-2">
              {SPACE_TYPES[b.spaceType]} {formatArea(b.areaM2)}, {b.city}
              {b.district && `, ${b.district}`}
            </td>
            <td className="p-2">{b.ownerName}</td>
            <td className="p-2">{b.renterName}</td>
            <td className="p-2">{formatCzk(b.priceMonth)}</td>
            <td className="p-2">
              {formatDate(b.startedAt)} – {b.endedAt ? formatDate(b.endedAt) : "…"}
            </td>
            <td className="p-2">
              <span className="chip">{BOOKING_STATUS[b.status]}</span>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

function Table({ head, children }: { head: string[]; children: React.ReactNode[] }) {
  if (children.length === 0) return <p className="muted">Zatím nic.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse bg-white text-sm">
        <thead>
          <tr className="border-b border-stone-200 text-left text-stone-500">
            {head.map((h) => (
              <th key={h} className="p-2">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
