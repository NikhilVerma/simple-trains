import type { Journey } from "./types";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const londonClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/**
 * Darwin gives bare "HH:MM" UK wall-clock times. Pin one to the calendar day
 * that puts it closest to `now`, so boards spanning midnight still work.
 */
export function resolveClock(hhmm: string, now: number): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(hhmm);
  if (!match) return null;
  const parts = Object.fromEntries(
    londonClock.formatToParts(now).map((p) => [p.type, Number(p.value)]),
  );
  const sinceMidnight =
    parts.hour * HOUR + parts.minute * MINUTE + parts.second * 1000 + (now % 1000);
  let time = now - sinceMidnight + Number(match[1]) * HOUR + Number(match[2]) * MINUTE;
  if (time < now - 6 * HOUR) time += DAY;
  else if (time > now + 18 * HOUR) time -= DAY;
  return time;
}

/** Drop trains that have gone, sort by arrival at B, and mark the ones not worth boarding. */
export function rankJourneys(
  journeys: Omit<Journey, "overtaken">[],
  now: number,
): Journey[] {
  const catchable = journeys.filter((j) => j.departure >= now - MINUTE);
  return catchable
    .map((j) => ({
      ...j,
      overtaken: catchable.some(
        (other) => other.departure >= j.departure && other.arrival < j.arrival,
      ),
    }))
    .sort((a, b) => a.arrival - b.arrival || a.departure - b.departure);
}
