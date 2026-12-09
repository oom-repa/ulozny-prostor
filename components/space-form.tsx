"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createSpace, photoUploads } from "@/app/actions";
import { FEATURES, SPACE_TYPES, type Feature, type SpaceStatus, type SpaceType } from "@/lib/spaces";

type Space = {
  type: SpaceType;
  areaM2: number;
  city: string;
  district: string;
  priceMonth: number;
  features: Feature[];
  forbiddenText: string;
  description: string;
  availableFrom: string;
  status: SpaceStatus;
  exactAddress: string;
};

/**
 * Formulář inzerátu. Nový inzerát: fotky se zmenší v prohlížeči, nahrají přes presigned URL
 * do Object Storage a server dostane jen jejich klíče. Úprava (`update`): bez fotek, se stavem.
 */
export function SpaceForm({ space, update }: { space?: Space; update?: (form: FormData) => Promise<void> }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");

  function submit(form: FormData) {
    setError("");
    startTransition(async () => {
      try {
        if (update) return await update(form);
        const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 5);
        form.delete("photos");
        setProgress("Nahrávám fotky…");
        const uploads = await photoUploads(files.length);
        await Promise.all(
          uploads.map(async ({ key, url }, i) => {
            const body = await shrinkImage(files[i]);
            const res = await fetch(url, { method: "PUT", body, headers: { "Content-Type": "image/jpeg" } });
            if (!res.ok) throw new Error("Nahrání fotky se nepovedlo");
            form.append("photoKeys", key);
          }),
        );
        setProgress("Ukládám inzerát…");
        router.push(`/prostor/${await createSpace(form)}?novy=1`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Nepovedlo se");
        setProgress("");
      }
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
      className="space-y-4"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="label">
          Typ prostoru
          <select name="type" required defaultValue={space?.type ?? "sklep"} className="input">
            {Object.entries(SPACE_TYPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Plocha (m²)
          <input name="areaM2" type="number" min={0.5} step="0.5" required defaultValue={space?.areaM2} className="input" />
        </label>
        <label className="label">
          Cena (Kč / měsíc)
          <input name="priceMonth" type="number" min={0} step={50} required defaultValue={space?.priceMonth} className="input" />
        </label>
        <label className="label">
          Město
          <input name="city" required defaultValue={space?.city} placeholder="např. Praha" className="input" />
        </label>
        <label className="label">
          Městská část
          <input name="district" defaultValue={space?.district} placeholder="např. Smíchov" className="input" />
        </label>
        <label className="label">
          Dostupné od
          <input
            name="availableFrom"
            type="date"
            required
            defaultValue={space?.availableFrom ?? new Date().toISOString().slice(0, 10)}
            className="input"
          />
        </label>
      </div>

      <label className="label">
        Přesná adresa
        <input name="exactAddress" required defaultValue={space?.exactAddress} placeholder="ulice, číslo, vchod…" className="input" />
        <span className="font-normal text-stone-500">Neukazuje se veřejně – uvidí ji jen nájemce po přijetí žádosti.</span>
      </label>

      <fieldset>
        <legend className="label mb-1">Vlastnosti</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {Object.entries(FEATURES).map(([value, label]) => (
            <label key={value} className="flex items-center gap-1">
              <input
                type="checkbox"
                name="features"
                value={value}
                defaultChecked={(space?.features as string[] | undefined)?.includes(value)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="label">
        Co je zakázáno skladovat
        <input name="forbiddenText" defaultValue={space?.forbiddenText} placeholder="např. hořlaviny, potraviny" className="input" />
      </label>
      <label className="label">
        Popis
        <textarea name="description" rows={4} defaultValue={space?.description} className="input" />
      </label>

      {update ? (
        <label className="label">
          Stav
          {space?.status === "occupied" ? (
            <span className="font-normal">Obsazené – po ukončení rezervace se inzerát vrátí mezi aktivní.</span>
          ) : (
            <select name="status" defaultValue={space?.status} className="input">
              <option value="active">Aktivní</option>
              <option value="hidden">Skryté</option>
            </select>
          )}
        </label>
      ) : (
        <label className="label">
          Fotky (1–5)
          <input name="photos" type="file" accept="image/*" multiple required className="input" />
        </label>
      )}

      {error && <p className="text-red-600">{error}</p>}
      <button disabled={pending} className="btn-primary">
        {pending ? progress || "Ukládám…" : update ? "Uložit změny" : "Zveřejnit inzerát"}
      </button>
    </form>
  );
}

/** Zmenší fotku na nejvýš 1600 px (JPEG), ať se rychle nahraje i z mobilu. */
async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob!), "image/jpeg", 0.82));
}
