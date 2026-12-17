import { resolveClock } from "./journeys";
import type { Journey } from "./types";

// The subset of the LDBWS GetDepBoardWithDetails response that we read.
interface DarwinCallingPoint {
  crs: string;
  st: string;
  /** "On time", "Delayed", "Cancelled" or an "HH:MM" estimate. */
  et?: string;
  isCancelled?: boolean;
}

interface DarwinService {
  serviceID: string;
  std: string;
  /** Same vocabulary as a calling point's `et`. */
  etd?: string;
  platform?: string;
  operator?: string;
  length?: number;
  isCancelled?: boolean;
  destination?: { locationName: string }[];
  subsequentCallingPoints?: { callingPoint: DarwinCallingPoint[] }[];
}

export interface DarwinBoard {
  generatedAt?: string;
  trainServices?: DarwinService[] | null;
}

/** Turn a scheduled time plus Darwin's estimate text into scheduled and live timestamps. */
function liveTime(scheduled: string, estimate: string | undefined, now: number) {
  const scheduledAt = resolveClock(scheduled, now);
  if (scheduledAt === null || estimate === "Cancelled") return null;
  const estimatedAt = estimate ? resolveClock(estimate, now) : null;
  return {
    scheduled: scheduledAt,
    live: estimatedAt ?? scheduledAt,
    unknown: estimate === "Delayed",
  };
}

export function parseBoard(
  board: DarwinBoard,
  to: string,
  now: number,
): Omit<Journey, "overtaken">[] {
  const journeys: Omit<Journey, "overtaken">[] = [];
  for (const service of board.trainServices ?? []) {
    if (service.isCancelled) continue;
    const departure = liveTime(service.std, service.etd, now);
    if (!departure) continue;

    // A train that splits has one list per portion; take the portion that reaches B.
    for (const { callingPoint } of service.subsequentCallingPoints ?? []) {
      const index = callingPoint.findIndex((point) => point.crs === to);
      if (index === -1) continue;
      const stop = callingPoint[index];
      if (stop.isCancelled) break;
      const arrival = liveTime(stop.st, stop.et, now);
      if (!arrival) break;
      // Arrival clock times earlier than departure mean the train crosses midnight.
      const nextDay = arrival.live < departure.live ? 24 * 60 * 60_000 : 0;

      journeys.push({
        id: service.serviceID,
        scheduledDeparture: departure.scheduled,
        departure: departure.live,
        scheduledArrival: arrival.scheduled + nextDay,
        arrival: arrival.live + nextDay,
        platform: service.platform ?? null,
        destination: service.destination?.map((d) => d.locationName).join(" & ") ?? "",
        operator: service.operator ?? "",
        stops: callingPoint.slice(0, index).filter((point) => !point.isCancelled).length,
        coaches: service.length || null,
        delayedUnknown: departure.unknown || arrival.unknown,
      });
      break;
    }
  }
  return journeys;
}

export async function fetchBoard(
  baseUrl: string,
  apiKey: string,
  from: string,
  to: string,
): Promise<DarwinBoard> {
  const url = `${baseUrl}/GetDepBoardWithDetails/${from}?filterCrs=${to}&filterType=to&numRows=10&timeWindow=120`;
  const response = await fetch(url, { headers: { "x-apikey": apiKey } });
  if (!response.ok) throw new Error(`Darwin responded ${response.status}`);
  return response.json();
}
