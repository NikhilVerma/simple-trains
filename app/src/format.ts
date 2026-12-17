const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** UK wall-clock time, whatever timezone the phone is in. */
export function formatClock(time: number): string {
  return clock.format(time);
}

export function minutesBetween(from: number, to: number): number {
  return Math.round((to - from) / 60_000);
}

export function formatLeavesIn(departure: number, now: number): string {
  const minutes = Math.floor((departure - now) / 60_000);
  if (minutes < 1) return "Leaving now";
  if (minutes < 60) return `Leaves in ${minutes} min`;
  return `Leaves in ${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function formatStops(stops: number): string {
  if (stops === 0) return "Non-stop";
  return stops === 1 ? "1 stop" : `${stops} stops`;
}
