import data from "./stations.json";

export interface Station {
  name: string;
  crs: string;
}

const stations: Station[] = (data as [string, string][]).map(([name, crs]) => ({ name, crs }));
const byCrs = new Map(stations.map((station) => [station.crs, station]));

export function stationByCrs(crs: string | null): Station | null {
  return (crs && byCrs.get(crs)) || null;
}

/** Code matches first, then names starting with the query, then names containing it. */
export function searchStations(query: string, limit = 40): Station[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const code: Station[] = [];
  const starts: Station[] = [];
  const contains: Station[] = [];
  for (const station of stations) {
    const name = station.name.toLowerCase();
    if (station.crs.toLowerCase() === q) code.push(station);
    else if (name.startsWith(q)) starts.push(station);
    else if (name.includes(q)) contains.push(station);
  }
  return [...code, ...starts, ...contains].slice(0, limit);
}
