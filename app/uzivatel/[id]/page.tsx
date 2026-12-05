import { notFound } from "next/navigation";
import { getUserPublic } from "@/lib/queries";

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUserPublic((await params).id);
  if (!user) notFound();
  return (
    <div className="max-w-2xl">
      <h1 className="h1">{user.name}</h1>
      <p>
        Úspěšné rezervace: <b>{user.successfulBookings}</b> · 👍 {user.thumbsUp} · 👎 {user.thumbsDown}
      </p>
      <p className="muted">Na webu od {user.createdAt.toLocaleDateString("cs-CZ")}</p>
      <h2 className="h2">Hodnocení</h2>
      {user.reviews.length === 0 ? (
        <p className="muted">Zatím bez hodnocení.</p>
      ) : (
        <ul className="space-y-2">
          {user.reviews.map((r, i) => (
            <li key={i} className="card">
              <span className="mr-2">{r.thumbsUp ? "👍" : "👎"}</span>
              {r.comment || <span className="muted">bez komentáře</span>}
              <div className="muted">
                {r.authorName} · {r.createdAt.toLocaleDateString("cs-CZ")}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
