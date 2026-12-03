export type OrderStationFields = {
  number: string;
  stations_to: string[];
  stations_from: string[];
  stations_any: string[];
  station_codes: string[];
};

export function normalizeDuplicateValue(value: string): string {
  return value.toUpperCase().replace(/[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]/g, "");
}

export function orderStationKeys(order: OrderStationFields): Set<string> {
  const values = [
    ...order.stations_to,
    ...order.stations_from,
    ...order.stations_any,
    ...order.station_codes,
  ];
  return new Set(values.map(normalizeDuplicateValue).filter(Boolean));
}

export function isSameOrderAndStation(a: OrderStationFields, b: OrderStationFields): boolean {
  const aNumber = normalizeDuplicateValue(a.number);
  if (!aNumber || aNumber !== normalizeDuplicateValue(b.number)) return false;
  const aStations = orderStationKeys(a);
  const bStations = orderStationKeys(b);
  if (!aStations.size || !bStations.size) return aStations.size === bStations.size;
  return Array.from(aStations).some((station) => bStations.has(station));
}

type LocalDuplicateRow = OrderStationFields & {
  selected: boolean;
  duplicate: string | null;
};

/** Keep duplicate rows visible for review, but exclude every later copy from saving. */
export function markLocalOrderDuplicates<T extends LocalDuplicateRow>(rows: T[]): T[] {
  const clean = rows.map((row) => ({ ...row, duplicate: null }));
  return clean.map((row, index) => {
    const earlierIndex = clean.slice(0, index).findIndex((candidate) => isSameOrderAndStation(candidate, row));
    if (earlierIndex < 0) return row;
    return {
      ...row,
      selected: false,
      duplicate: `Повтор в файле: номер и станция совпадают с записью ${earlierIndex + 1}`,
    };
  });
}
