import Link from "next/link";
import { getUserPublic } from "@/lib/queries";

/** Jméno uživatele s počtem úspěšných rezervací a palci – základ důvěry. */
export async function UserBadge({ userId }: { userId: string }) {
  const user = await getUserPublic(userId);
  if (!user) return null;
  return (
    <Link href={`/uzivatel/${user.userId}`} className="inline-flex flex-wrap items-baseline gap-x-2 underline-offset-2 hover:underline">
      <span className="font-medium">{user.name}</span>
      <span className="muted">
        {user.successfulBookings}× úspěšná rezervace · 👍 {user.thumbsUp} · 👎 {user.thumbsDown}
      </span>
    </Link>
  );
}
