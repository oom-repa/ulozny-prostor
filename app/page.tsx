import Link from "next/link";
import { SpaceCard } from "@/components/space-card";
import { activeCities, searchSpaces } from "@/lib/queries";
import { FEATURES, SPACE_TYPES, parseFilters } from "@/lib/spaces";

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const filters = parseFilters(await searchParams);
  const [results, cities] = await Promise.all([searchSpaces(filters), activeCities()]);

  return (
    <div>
      <section className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">Sklepy, garáže a půdy od sousedů</h1>
        <p className="mt-1 text-stone-600">
          Najděte, kam uskladnit pneumatiky, krabice nebo kolo. Volný prostor?{" "}
          <Link href="/nabidnout" className="font-medium text-emerald-800 underline">
            Nabídněte ho
          </Link>
          .
        </p>
      </section>

      <form className="card mb-6 grid gap-3 sm:grid-cols-4">
        <label className="label">
          Město
          <input name="city" list="cities" defaultValue={filters.city} placeholder="např. Brno" className="input" />
          <datalist id="cities">
            {cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label className="label">
          Městská část
          <input name="district" defaultValue={filters.district} placeholder="např. Žabovřesky" className="input" />
        </label>
        <label className="label">
          Typ
          <select name="type" defaultValue={filters.type ?? ""} className="input">
            <option value="">Všechny</option>
            {Object.entries(SPACE_TYPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Cena max. (Kč/měs.)
          <input name="priceMax" type="number" min={0} defaultValue={filters.priceMax} className="input" />
        </label>
        <label className="label">
          Plocha od (m²)
          <input name="areaMin" type="number" min={0} step="0.5" defaultValue={filters.areaMin} className="input" />
        </label>
        <label className="label">
          Plocha do (m²)
          <input name="areaMax" type="number" min={0} step="0.5" defaultValue={filters.areaMax} className="input" />
        </label>
        <label className="label">
          Řazení
          <select name="sort" defaultValue={filters.sort} className="input">
            <option value="new">Nejnovější</option>
            <option value="price">Cena od nejnižší</option>
            <option value="price_desc">Cena od nejvyšší</option>
            <option value="m2">Cena za m² od nejnižší</option>
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button className="btn-primary flex-1">Hledat</button>
          <Link href="/" className="btn">
            Zrušit
          </Link>
        </div>
        <fieldset className="flex flex-wrap gap-x-4 gap-y-1 text-sm sm:col-span-4">
          <legend className="sr-only">Vlastnosti</legend>
          {Object.entries(FEATURES).map(([value, label]) => (
            <label key={value} className="flex items-center gap-1">
              <input type="checkbox" name="f" value={value} defaultChecked={(filters.features as string[]).includes(value)} />
              {label}
            </label>
          ))}
        </fieldset>
      </form>

      <p className="muted mb-3">Nalezeno: {results.length}</p>
      {results.length === 0 ? (
        <p className="card text-center text-stone-600">Nic jsme nenašli. Zkuste uvolnit filtry.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((space) => (
            <SpaceCard key={space.id} space={space} />
          ))}
        </div>
      )}
    </div>
  );
}
