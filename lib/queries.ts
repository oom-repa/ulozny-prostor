import { and, asc, count, desc, eq, gte, inArray, lte, or, sql } from "drizzle-orm";
import { alias, type AnyPgColumn } from "drizzle-orm/pg-core";
import { DEMO_DOMAIN } from "@/lib/demo-account";
import { db } from "@/lib/db";
import { bookingRequests, bookings, profiles, reviews, spacePhotos, spaces } from "@/lib/schema";
import type { SearchFilters } from "@/lib/spaces";

// Čtení dat. Pravidlo soukromí: přesná adresa a kontakty (e-mail, telefon) se čtou
// jen ve getOwnSpaces (vlastník) a getBookingForParty (strany rezervace).

/** Sloupce inzerátu bez přesné adresy – jediné, co smí ven veřejně. */
const publicColumns = {
  id: spaces.id,
  ownerId: spaces.ownerId,
  type: spaces.type,
  areaM2: spaces.areaM2,
  city: spaces.city,
  district: spaces.district,
  priceMonth: spaces.priceMonth,
  features: spaces.features,
  forbiddenText: spaces.forbiddenText,
  description: spaces.description,
  availableFrom: spaces.availableFrom,
  status: spaces.status,
};

const firstPhoto = sql<string | null>`(
  SELECT storage_key FROM space_photos p WHERE p.space_id = ${spaces.id} ORDER BY p.position LIMIT 1
)`;

const containsText = (column: AnyPgColumn, value: string) =>
  sql`unaccent(${column}) ILIKE unaccent(${`%${value}%`})`;

export async function searchSpaces(f: SearchFilters) {
  const where = [eq(spaces.status, "active")];
  if (f.city) where.push(containsText(spaces.city, f.city));
  if (f.district) where.push(containsText(spaces.district, f.district));
  if (f.type) where.push(eq(spaces.type, f.type));
  if (f.areaMin) where.push(gte(spaces.areaM2, f.areaMin));
  if (f.areaMax) where.push(lte(spaces.areaM2, f.areaMax));
  if (f.priceMax) where.push(lte(spaces.priceMonth, f.priceMax));
  if (f.features.length) where.push(sql`${spaces.features} @> ${JSON.stringify(f.features)}::jsonb`);

  const order = {
    price: [asc(spaces.priceMonth)],
    price_desc: [desc(spaces.priceMonth)],
    m2: [asc(sql`${spaces.priceMonth} / ${spaces.areaM2}`)],
    new: [desc(spaces.createdAt)],
  }[f.sort];

  return db()
    .select({ ...publicColumns, photoKey: firstPhoto })
    .from(spaces)
    .where(and(...where))
    .orderBy(...order);
}

/** Města s aktivními inzeráty (nabídka ve filtru). */
export async function activeCities() {
  const rows = await db()
    .selectDistinct({ city: spaces.city })
    .from(spaces)
    .where(eq(spaces.status, "active"))
    .orderBy(spaces.city);
  return rows.map((r) => r.city);
}

/** Detail inzerátu pro kohokoli – bez adresy. Skrytý vidí jen vlastník. */
export async function getPublicSpace(id: string, viewerId?: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [space] = await db().select(publicColumns).from(spaces).where(eq(spaces.id, id));
  if (!space || (space.status === "hidden" && space.ownerId !== viewerId)) return null;
  const photos = await db()
    .select({ key: spacePhotos.storageKey })
    .from(spacePhotos)
    .where(eq(spacePhotos.spaceId, id))
    .orderBy(spacePhotos.position);
  return { ...space, photoKeys: photos.map((p) => p.key) };
}

/** Veřejné údaje uživatele: jméno, počet úspěšných rezervací a hodnocení. */
export async function getUserPublic(userId: string) {
  const [profile] = await db()
    .select({ userId: profiles.userId, name: profiles.name, createdAt: profiles.createdAt })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  if (!profile) return null;
  const [{ done }] = await db()
    .select({ done: count() })
    .from(bookings)
    .where(and(eq(bookings.status, "ended"), or(eq(bookings.ownerId, userId), eq(bookings.renterId, userId))));
  const received = await db()
    .select({
      thumbsUp: reviews.thumbsUp,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      authorName: profiles.name,
    })
    .from(reviews)
    .leftJoin(profiles, eq(profiles.userId, reviews.authorId))
    .where(eq(reviews.targetId, userId))
    .orderBy(desc(reviews.createdAt));
  return {
    ...profile,
    successfulBookings: done,
    thumbsUp: received.filter((r) => r.thumbsUp).length,
    thumbsDown: received.filter((r) => !r.thumbsUp).length,
    reviews: received,
  };
}

/** Vlastní inzerát včetně adresy (jen pro vlastníka). */
export async function getOwnSpace(id: string, ownerId: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [space] = await db()
    .select()
    .from(spaces)
    .where(and(eq(spaces.id, id), eq(spaces.ownerId, ownerId)));
  return space ?? null;
}

const requester = alias(profiles, "requester");
const owner = alias(profiles, "owner");
const renter = alias(profiles, "renter");

const bookingColumns = {
  id: bookings.id,
  status: bookings.status,
  priceMonth: bookings.priceMonth,
  startedAt: bookings.startedAt,
  endedAt: bookings.endedAt,
  spaceId: spaces.id,
  spaceType: spaces.type,
  areaM2: spaces.areaM2,
  city: spaces.city,
  district: spaces.district,
};

/** Přehled vlastníka: jeho prostory, čekající žádosti a rezervace (i historie). */
export async function getOwnerOverview(userId: string) {
  const ownSpaces = await db()
    .select({ ...publicColumns, photoKey: firstPhoto })
    .from(spaces)
    .where(eq(spaces.ownerId, userId))
    .orderBy(desc(spaces.createdAt));
  const spaceIds = ownSpaces.map((s) => s.id);
  const requests = spaceIds.length
    ? await db()
        .select({
          id: bookingRequests.id,
          spaceId: bookingRequests.spaceId,
          whatText: bookingRequests.whatText,
          volumeText: bookingRequests.volumeText,
          fromDate: bookingRequests.fromDate,
          durationMonths: bookingRequests.durationMonths,
          message: bookingRequests.message,
          createdAt: bookingRequests.createdAt,
          requesterId: bookingRequests.requesterId,
          requesterName: requester.name, // jen jméno; kontakt až po přijetí
        })
        .from(bookingRequests)
        .leftJoin(requester, eq(requester.userId, bookingRequests.requesterId))
        .where(and(inArray(bookingRequests.spaceId, spaceIds), eq(bookingRequests.status, "pending")))
        .orderBy(asc(bookingRequests.createdAt))
    : [];
  const ownerBookings = await db()
    .select({ ...bookingColumns, otherName: renter.name })
    .from(bookings)
    .innerJoin(spaces, eq(spaces.id, bookings.spaceId))
    .leftJoin(renter, eq(renter.userId, bookings.renterId))
    .where(eq(bookings.ownerId, userId))
    .orderBy(desc(bookings.createdAt));
  return { spaces: ownSpaces, requests, bookings: ownerBookings };
}

/** Přehled nájemce: jeho žádosti a rezervace (i historie). */
export async function getRenterOverview(userId: string) {
  const requests = await db()
    .select({
      id: bookingRequests.id,
      status: bookingRequests.status,
      whatText: bookingRequests.whatText,
      fromDate: bookingRequests.fromDate,
      durationMonths: bookingRequests.durationMonths,
      createdAt: bookingRequests.createdAt,
      spaceId: spaces.id,
      spaceType: spaces.type,
      areaM2: spaces.areaM2,
      city: spaces.city,
      district: spaces.district,
      priceMonth: spaces.priceMonth,
    })
    .from(bookingRequests)
    .innerJoin(spaces, eq(spaces.id, bookingRequests.spaceId))
    .where(eq(bookingRequests.requesterId, userId))
    .orderBy(desc(bookingRequests.createdAt));
  const renterBookings = await db()
    .select({ ...bookingColumns, otherName: owner.name })
    .from(bookings)
    .innerJoin(spaces, eq(spaces.id, bookings.spaceId))
    .leftJoin(owner, eq(owner.userId, bookings.ownerId))
    .where(eq(bookings.renterId, userId))
    .orderBy(desc(bookings.createdAt));
  return { requests, bookings: renterBookings };
}

/** Rezervace s adresou a kontakty – jen pro vlastníka nebo nájemce, jinak null. */
export async function getBookingForParty(id: string, userId: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [row] = await db()
    .select({
      booking: bookings,
      space: spaces,
      owner: { userId: owner.userId, name: owner.name, email: owner.email, phone: owner.phone },
      renter: { userId: renter.userId, name: renter.name, email: renter.email, phone: renter.phone },
      request: {
        whatText: bookingRequests.whatText,
        volumeText: bookingRequests.volumeText,
        durationMonths: bookingRequests.durationMonths,
        message: bookingRequests.message,
      },
    })
    .from(bookings)
    .innerJoin(spaces, eq(spaces.id, bookings.spaceId))
    .leftJoin(owner, eq(owner.userId, bookings.ownerId))
    .leftJoin(renter, eq(renter.userId, bookings.renterId))
    .leftJoin(bookingRequests, eq(bookingRequests.id, bookings.requestId))
    .where(and(eq(bookings.id, id), or(eq(bookings.ownerId, userId), eq(bookings.renterId, userId))));
  if (!row) return null;
  const bookingReviews = await db().select().from(reviews).where(eq(reviews.bookingId, id));
  return { ...row, reviews: bookingReviews };
}

// --- Administrace (provozovatel) ---

const spaceOwner = alias(profiles, "space_owner");
const DEMO_EMAIL_LIKE = `%${DEMO_DOMAIN}`;

/**
 * Přehled pro provozovatele: inzeráty, žádosti a rezervace, bez adres a kontaktů.
 * `demoOnly` (demo účet provozovatele, přístup je veřejný): jen řádky, kde jsou všechny strany demo účty,
 * aby nikdo přes demo neviděl žádosti a rezervace skutečných uživatelů.
 */
export async function getAdminOverview(demoOnly: boolean) {
  const demo = (email: AnyPgColumn) => (demoOnly ? sql`${email} LIKE ${DEMO_EMAIL_LIKE}` : sql`true`);

  const users = await db()
    .select({ count: count() })
    .from(profiles)
    .where(demo(profiles.email));

  const allSpaces = await db()
    .select({ ...publicColumns, ownerName: owner.name, createdAt: spaces.createdAt })
    .from(spaces)
    .innerJoin(owner, eq(owner.userId, spaces.ownerId))
    .where(demo(owner.email))
    .orderBy(desc(spaces.createdAt));

  const requests = await db()
    .select({
      id: bookingRequests.id,
      status: bookingRequests.status,
      whatText: bookingRequests.whatText,
      fromDate: bookingRequests.fromDate,
      createdAt: bookingRequests.createdAt,
      spaceId: spaces.id,
      spaceType: spaces.type,
      areaM2: spaces.areaM2,
      city: spaces.city,
      requesterName: requester.name,
      ownerName: spaceOwner.name,
    })
    .from(bookingRequests)
    .innerJoin(spaces, eq(spaces.id, bookingRequests.spaceId))
    .innerJoin(requester, eq(requester.userId, bookingRequests.requesterId))
    .innerJoin(spaceOwner, eq(spaceOwner.userId, spaces.ownerId))
    .where(and(demo(requester.email), demo(spaceOwner.email)))
    .orderBy(desc(bookingRequests.createdAt));

  const allBookings = await db()
    .select({ ...bookingColumns, ownerName: owner.name, renterName: renter.name })
    .from(bookings)
    .innerJoin(spaces, eq(spaces.id, bookings.spaceId))
    .innerJoin(owner, eq(owner.userId, bookings.ownerId))
    .innerJoin(renter, eq(renter.userId, bookings.renterId))
    .where(and(demo(owner.email), demo(renter.email)))
    .orderBy(desc(bookings.createdAt));

  return { users: users[0].count, spaces: allSpaces, requests, bookings: allBookings };
}
