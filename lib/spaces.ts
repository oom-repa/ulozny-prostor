// Číselníky a čistá logika (bez DB) – sdílí je stránky, server actions i testy.

export const SPACE_TYPES = {
  sklep: "Sklep",
  garaz: "Garáž",
  puda: "Půda",
  mistnost: "Místnost",
  venku: "Venkovní stání",
} as const;
export type SpaceType = keyof typeof SPACE_TYPES;

export const FEATURES = {
  suche: "Suché",
  vytapene: "Vytápěné",
  uzamykatelne: "Uzamykatelné",
  nonstop: "Přístup 24/7",
  prizemi: "Přízemí / výtah",
  elektrina: "Elektřina",
  hlidane: "Hlídané",
} as const;
export type Feature = keyof typeof FEATURES;

export const SPACE_STATUS = { active: "Aktivní", occupied: "Obsazené", hidden: "Skryté" } as const;
export type SpaceStatus = keyof typeof SPACE_STATUS;

export const REQUEST_STATUS = { pending: "Čeká na vlastníka", accepted: "Přijato", rejected: "Odmítnuto" } as const;
export type RequestStatus = keyof typeof REQUEST_STATUS;

export const BOOKING_STATUS = { agreed: "Domluveno", stored: "Uskladněno", ended: "Ukončeno" } as const;
export type BookingStatus = keyof typeof BOOKING_STATUS;

/** Další stav rezervace: domluveno → uskladněno → ukončeno. */
export function nextBookingStatus(status: BookingStatus): BookingStatus | null {
  if (status === "agreed") return "stored";
  if (status === "stored") return "ended";
  return null;
}

export const isSpaceType = (v: string): v is SpaceType => v in SPACE_TYPES;
export const isFeature = (v: string): v is Feature => v in FEATURES;

/** Cena za m² a měsíc, zaokrouhlená na celé koruny. */
export function pricePerM2(priceMonth: number, areaM2: number) {
  return Math.round(priceMonth / areaM2);
}

const czk = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 0 });
export const formatCzk = (n: number) => `${czk.format(n)} Kč`;
export const formatArea = (n: number) => `${new Intl.NumberFormat("cs-CZ").format(n)} m²`;
export const formatDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("cs-CZ") : "–");
export const formatDuration = (months: number | null) => (months ? `${months} měs.` : "na neurčito");

export type SearchFilters = {
  city?: string;
  district?: string;
  type?: SpaceType;
  areaMin?: number;
  areaMax?: number;
  priceMax?: number;
  features: Feature[];
  sort: "price" | "price_desc" | "m2" | "new";
};

/** Filtry z query stringu stránky hledání. Neplatné hodnoty se tiše ignorují. */
export function parseFilters(params: Record<string, string | string[] | undefined>): SearchFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  const num = (k: string) => {
    const n = Number(one(k)?.replace(",", "."));
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const type = one("type");
  const sort = one("sort");
  const features = ([] as string[]).concat(params.f ?? []).filter(isFeature);
  return {
    city: one("city"),
    district: one("district"),
    type: type && isSpaceType(type) ? type : undefined,
    areaMin: num("areaMin"),
    areaMax: num("areaMax"),
    priceMax: num("priceMax"),
    features,
    sort: sort === "price" || sort === "price_desc" || sort === "m2" ? sort : "new",
  };
}
