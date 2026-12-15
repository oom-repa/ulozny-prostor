"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/access";
import { currentUser } from "@/lib/auth";
import { db, pool } from "@/lib/db";
import { resetDemoData } from "@/lib/demo-seed.mjs";
import { REF_COOKIE } from "@/lib/feedback";
import { isOperatorEmail } from "@/lib/operator";
import { bookingRequests, bookings, demands, profiles, reviews, spacePhotos, spaces } from "@/lib/schema";
import { isFeature, isSpaceType, nextBookingStatus, parseFilters } from "@/lib/spaces";
import { deletePhotos, newPhotoKey, uploadUrl } from "@/lib/storage";

// Zápisy. Oprávnění („RLS“ ze zadání) se kontrolují tady: vlastník mění jen své
// inzeráty a žádosti o ně, rezervaci posouvají a hodnotí jen její dvě strany.

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const today = () => new Date().toISOString().slice(0, 10);
const MAX_PHOTOS = 5;

// --- Profil ---

export async function saveProfile(form: FormData) {
  const profile = await requireProfile();
  await db()
    .update(profiles)
    .set({ name: text(form, "name") || profile.name, phone: text(form, "phone") })
    .where(eq(profiles.userId, profile.userId));
  revalidatePath("/", "layout");
  redirect("/profil?ulozeno=1");
}

// --- Inzeráty ---

/** Presigned URL pro nahrání fotek přímo z prohlížeče do Object Storage. */
export async function photoUploads(howMany: number) {
  const profile = await requireProfile();
  const keys = Array.from({ length: Math.min(howMany, MAX_PHOTOS) }, () => newPhotoKey(profile.userId));
  return Promise.all(keys.map(async (key) => ({ key, url: await uploadUrl(key) })));
}

function spaceValues(form: FormData) {
  const type = text(form, "type");
  if (!isSpaceType(type)) throw new Error("Neplatný typ prostoru");
  return {
    type,
    areaM2: Number(text(form, "areaM2").replace(",", ".")),
    city: text(form, "city"),
    district: text(form, "district"),
    priceMonth: Math.round(Number(text(form, "priceMonth"))),
    features: form.getAll("features").map(String).filter(isFeature),
    forbiddenText: text(form, "forbiddenText"),
    description: text(form, "description"),
    availableFrom: text(form, "availableFrom") || today(),
    exactAddress: text(form, "exactAddress"),
  };
}

export async function createSpace(form: FormData) {
  const profile = await requireProfile();
  // Fotky už jsou nahrané; přijmeme jen klíče pod složkou tohoto uživatele.
  const photoKeys = form
    .getAll("photoKeys")
    .map(String)
    .filter((key) => key.startsWith(`${profile.userId}/`))
    .slice(0, MAX_PHOTOS);
  const [space] = await db()
    .insert(spaces)
    .values({ ownerId: profile.userId, status: "active", ...spaceValues(form) })
    .returning({ id: spaces.id });
  if (photoKeys.length) {
    await db()
      .insert(spacePhotos)
      .values(photoKeys.map((storageKey, position) => ({ spaceId: space.id, storageKey, position })));
  }
  return space.id;
}

export async function updateSpace(spaceId: string, form: FormData) {
  const profile = await requireProfile();
  const [space] = await db()
    .select({ status: spaces.status })
    .from(spaces)
    .where(and(eq(spaces.id, spaceId), eq(spaces.ownerId, profile.userId)));
  if (!space) throw new Error("Inzerát nenalezen");
  // Obsazený prostor zůstává obsazený, dokud rezervace neskončí.
  const wanted = text(form, "status") === "hidden" ? "hidden" : "active";
  const status = space.status === "occupied" ? "occupied" : wanted;
  await db()
    .update(spaces)
    .set({ ...spaceValues(form), status })
    .where(eq(spaces.id, spaceId));
  redirect("/moje-prostory");
}

// --- Žádosti ---

export async function sendRequest(spaceId: string, form: FormData) {
  const profile = await requireProfile();
  const [space] = await db()
    .select({ ownerId: spaces.ownerId, status: spaces.status })
    .from(spaces)
    .where(eq(spaces.id, spaceId));
  if (!space || space.status !== "active") throw new Error("Prostor teď není volný");
  if (space.ownerId === profile.userId) throw new Error("O vlastní prostor žádat nelze");
  const duration = Number(text(form, "durationMonths"));
  await db()
    .insert(bookingRequests)
    .values({
      spaceId,
      requesterId: profile.userId,
      whatText: text(form, "whatText"),
      volumeText: text(form, "volumeText"),
      fromDate: text(form, "fromDate") || today(),
      durationMonths: duration > 0 ? duration : null,
      message: text(form, "message"),
    });
  redirect("/moje-veci?odeslano=1");
}

/** Žádost o vlastní prostor ve stavu „čeká“, jinak chyba. */
async function ownPendingRequest(requestId: string, userId: string) {
  const [row] = await db()
    .select({ request: bookingRequests, space: spaces })
    .from(bookingRequests)
    .innerJoin(spaces, eq(spaces.id, bookingRequests.spaceId))
    .where(and(eq(bookingRequests.id, requestId), eq(spaces.ownerId, userId), eq(bookingRequests.status, "pending")));
  if (!row) throw new Error("Žádost nenalezena");
  return row;
}

/** Přijetí žádosti: vznikne rezervace, prostor je obsazený, ostatní žádosti se odmítnou. */
export async function acceptRequest(requestId: string) {
  const profile = await requireProfile();
  const { request, space } = await ownPendingRequest(requestId, profile.userId);
  if (space.status === "occupied") throw new Error("Prostor už má aktivní rezervaci");
  const bookingId = await db().transaction(async (tx) => {
    const [booking] = await tx
      .insert(bookings) // unikátní index hlídá jedinou aktivní rezervaci na prostor
      .values({
        spaceId: space.id,
        requestId: request.id,
        ownerId: space.ownerId,
        renterId: request.requesterId,
        priceMonth: space.priceMonth,
        startedAt: request.fromDate,
      })
      .returning({ id: bookings.id });
    await tx.update(bookingRequests).set({ status: "accepted" }).where(eq(bookingRequests.id, request.id));
    await tx
      .update(bookingRequests)
      .set({ status: "rejected" })
      .where(
        and(
          eq(bookingRequests.spaceId, space.id),
          eq(bookingRequests.status, "pending"),
          ne(bookingRequests.id, request.id),
        ),
      );
    await tx.update(spaces).set({ status: "occupied" }).where(eq(spaces.id, space.id));
    return booking.id;
  });
  redirect(`/rezervace/${bookingId}`);
}

export async function rejectRequest(requestId: string) {
  const profile = await requireProfile();
  const { request } = await ownPendingRequest(requestId, profile.userId);
  await db().update(bookingRequests).set({ status: "rejected" }).where(eq(bookingRequests.id, request.id));
  revalidatePath("/moje-prostory");
}

// --- Rezervace ---

async function partyBooking(bookingId: string, userId: string) {
  const [booking] = await db().select().from(bookings).where(eq(bookings.id, bookingId));
  if (!booking || (booking.ownerId !== userId && booking.renterId !== userId)) throw new Error("Rezervace nenalezena");
  return booking;
}

/** Posune rezervaci o stav dál; po ukončení se inzerát vrátí mezi aktivní. */
export async function advanceBooking(bookingId: string) {
  const profile = await requireProfile();
  const booking = await partyBooking(bookingId, profile.userId);
  const next = nextBookingStatus(booking.status);
  if (!next) return;
  await db().transaction(async (tx) => {
    await tx
      .update(bookings)
      .set({ status: next, endedAt: next === "ended" ? today() : null })
      .where(eq(bookings.id, booking.id));
    if (next === "ended") await tx.update(spaces).set({ status: "active" }).where(eq(spaces.id, booking.spaceId));
  });
  revalidatePath(`/rezervace/${booking.id}`);
}

export async function addReview(bookingId: string, form: FormData) {
  const profile = await requireProfile();
  const booking = await partyBooking(bookingId, profile.userId);
  if (booking.status !== "ended") throw new Error("Hodnotit lze až po ukončení");
  await db()
    .insert(reviews)
    .values({
      bookingId: booking.id,
      authorId: profile.userId,
      targetId: booking.ownerId === profile.userId ? booking.renterId : booking.ownerId,
      thumbsUp: text(form, "thumbs") === "up",
      comment: text(form, "comment"),
    })
    .onConflictDoNothing();
  revalidatePath(`/rezervace/${booking.id}`);
}

// --- Poptávka z hledání bez výsledku ---

/** „Co a kde chcete uskladnit?“ → uložená poptávka s filtry hledání (i bez přihlášení). */
export async function saveDemand(form: FormData) {
  const query = text(form, "query");
  const whatText = text(form, "whatText").slice(0, 1000);
  const params = new URLSearchParams(query);
  if (whatText) {
    const filters = parseFilters(Object.fromEntries(params));
    const user = await currentUser();
    await db()
      .insert(demands)
      .values({
        whatText,
        city: filters.city ?? "",
        district: filters.district ?? "",
        type: filters.type ?? null,
        areaMin: filters.areaMin ?? null,
        areaMax: filters.areaMax ?? null,
        priceMax: filters.priceMax ?? null,
        userId: user?.id ?? null,
        ref: decodeURIComponent((await cookies()).get(REF_COOKIE)?.value ?? "").slice(0, 100),
      });
  }
  params.set("poptavka", "1");
  redirect(`/?${params}`);
}

// --- Demo data ---

/**
 * „Přegenerovat demo data“ (jen provozovatel): smaže všechna data demo účtů a nahraje výchozí sadu znovu,
 * včetně demo účtů všech rolí, s daty relativně k dnešku (lib/demo-seed.mjs). Data skutečných účtů nemění.
 */
export async function regenerateDemoData() {
  const profile = await requireProfile();
  if (!isOperatorEmail(profile.email, process.env.OPERATOR_EMAILS)) throw new Error("Jen pro provozovatele");
  const client = await pool().connect();
  let photoKeys: string[];
  try {
    photoKeys = await resetDemoData(client, process.env.DEMO_PASSWORD);
  } finally {
    client.release();
  }
  // Fotky v Object Storage jsou jen úklid; když se nepovede, demo data jsou i tak v pořádku.
  if (photoKeys.length) await deletePhotos(photoKeys).catch((error) => console.error("demo data: fotky nesmazány", error));
  revalidatePath("/", "layout");
  redirect("/administrace?pregenerovano=1");
}
