import type { Journey } from "./types";

const MINUTE = 60_000;

// [leaves in, journey minutes, minutes late, platform, stops, destination, operator, coaches]
const PATTERN = [
  [4, 38, 0, "1", 7, "Moorgate", "Great Northern", 6],
  [9, 22, 3, "2", 0, "Brighton", "Thameslink", 12],
  [21, 27, 0, "2", 2, "London Kings Cross", "Great Northern", 8],
  [34, 38, 4, "1", 7, "Moorgate", "Great Northern", 6],
  [39, 22, 0, null, 0, "Horsham", "Thameslink", 12],
] as const;

/** Made-up trains relative to now, so the app is usable before a Darwin key exists. */
export function demoJourneys(now: number): Omit<Journey, "overtaken">[] {
  const minute = Math.floor(now / MINUTE) * MINUTE;
  return PATTERN.map(([leavesIn, duration, late, platform, stops, destination, operator, coaches], i) => {
    const scheduledDeparture = minute + (leavesIn - late) * MINUTE;
    return {
      id: `demo-${i}`,
      scheduledDeparture,
      departure: scheduledDeparture + late * MINUTE,
      scheduledArrival: scheduledDeparture + duration * MINUTE,
      arrival: scheduledDeparture + (duration + late) * MINUTE,
      platform,
      destination,
      operator,
      stops,
      coaches,
      delayedUnknown: false,
    };
  });
}
