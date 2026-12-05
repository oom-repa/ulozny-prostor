import Link from "next/link";
import { FEATURES, SPACE_STATUS, SPACE_TYPES, formatArea, formatCzk, pricePerM2, type Feature, type SpaceStatus, type SpaceType } from "@/lib/spaces";
import { photoUrl } from "@/lib/storage";

type Props = {
  space: {
    id: string;
    type: SpaceType;
    areaM2: number;
    city: string;
    district: string;
    priceMonth: number;
    features: Feature[];
    status: SpaceStatus;
    photoKey: string | null;
  };
  showStatus?: boolean;
};

/** Karta inzerátu: typ, m², Kč/měs a Kč/m² čitelné na první pohled. */
export async function SpaceCard({ space, showStatus }: Props) {
  const photo = space.photoKey ? await photoUrl(space.photoKey) : null;
  return (
    <Link href={`/prostor/${space.id}`} className="card block overflow-hidden p-0 transition hover:shadow-md">
      <div className="flex aspect-[4/3] items-center justify-center bg-stone-200 text-4xl">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- krátkodobá presigned URL, bez optimalizace
          <img src={photo} alt="" className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden>📦</span>
        )}
      </div>
      <div className="space-y-1 p-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-semibold">
            {SPACE_TYPES[space.type]} · {formatArea(space.areaM2)}
          </span>
          {showStatus && <span className="chip">{SPACE_STATUS[space.status]}</span>}
        </div>
        <div className="text-lg font-bold text-emerald-800">{formatCzk(space.priceMonth)} / měs.</div>
        <div className="muted">
          {formatCzk(pricePerM2(space.priceMonth, space.areaM2))} / m² · {space.city}
          {space.district && `, ${space.district}`}
        </div>
        {space.features.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {space.features.map((f) => (
              <span key={f} className="chip">
                {FEATURES[f]}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
