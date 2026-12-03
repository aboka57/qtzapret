import { describe, expect, it } from "vitest";

import { isSameOrderAndStation, markLocalOrderDuplicates } from "../lib/order-duplicates";

const fields = {
  stations_to: [] as string[],
  stations_from: [] as string[],
  stations_any: [] as string[],
  station_codes: [] as string[],
};

describe("order duplicate rules", () => {
  it("rejects the same order number for the same station", () => {
    expect(isSameOrderAndStation(
      { ...fields, number: "2177", stations_to: ["Алматы-1"] },
      { ...fields, number: "2177", stations_to: ["Алматы-1"] },
    )).toBe(true);
  });

  it("allows the same order number for different stations", () => {
    expect(isSameOrderAndStation(
      { ...fields, number: "2177", stations_to: ["Алматы-1"] },
      { ...fields, number: "2177", stations_to: ["Достык"] },
    )).toBe(false);
  });

  it("matches station spelling regardless of case, spaces and punctuation", () => {
    expect(isSameOrderAndStation(
      { ...fields, number: " № 21-77/Ц ", stations_from: ["Алматы 1"] },
      { ...fields, number: "2177Ц", stations_any: ["алматы-1"] },
    )).toBe(true);
  });

  it("rejects a repeated stationless order number", () => {
    expect(isSameOrderAndStation(
      { ...fields, number: "3148" },
      { ...fields, number: "3148" },
    )).toBe(true);
  });

  it("allows different order numbers for one station", () => {
    expect(isSameOrderAndStation(
      { ...fields, number: "2177", stations_to: ["Алматы-1"] },
      { ...fields, number: "2178", stations_to: ["Алматы-1"] },
    )).toBe(false);
  });

  it("excludes only later duplicate rows from an import", () => {
    const rows = [
      { ...fields, number: "2177", stations_to: ["Алматы-1"], selected: true, duplicate: null },
      { ...fields, number: "2177", stations_to: ["Алматы-1"], selected: true, duplicate: null },
      { ...fields, number: "2177", stations_to: ["Достык"], selected: true, duplicate: null },
    ];
    const marked = markLocalOrderDuplicates(rows);
    expect(marked.map((row) => row.selected)).toEqual([true, false, true]);
    expect(marked[1]?.duplicate).toContain("записью 1");
    expect(marked[2]?.duplicate).toBeNull();
  });
});
