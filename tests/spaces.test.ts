import assert from "node:assert/strict";
import { test } from "node:test";
import { nextBookingStatus, parseFilters, pricePerM2 } from "../lib/spaces.ts";

test("cena za m² se počítá a zaokrouhluje", () => {
  assert.equal(pricePerM2(1500, 6), 250);
  assert.equal(pricePerM2(1000, 3), 333);
});

test("rezervace prochází stavy domluveno → uskladněno → ukončeno", () => {
  assert.equal(nextBookingStatus("agreed"), "stored");
  assert.equal(nextBookingStatus("stored"), "ended");
  assert.equal(nextBookingStatus("ended"), null);
});

test("filtry z URL: neplatné hodnoty se ignorují", () => {
  const f = parseFilters({ city: " Brno ", type: "garaz", areaMin: "5", priceMax: "abc", f: ["suche", "nesmysl"], sort: "m2" });
  assert.deepEqual(f, {
    city: "Brno",
    district: undefined,
    type: "garaz",
    areaMin: 5,
    areaMax: undefined,
    priceMax: undefined,
    features: ["suche"],
    sort: "m2",
  });
  assert.equal(parseFilters({ type: "hrad" }).type, undefined);
  assert.equal(parseFilters({}).sort, "new");
});
