/** One direct train from A to B. All times are epoch milliseconds. */
export interface Journey {
  id: string;
  scheduledDeparture: number;
  /** Live expected departure from A. */
  departure: number;
  scheduledArrival: number;
  /** Live expected arrival at B. */
  arrival: number;
  platform: string | null;
  /** Where the train terminates, e.g. "Brighton". */
  destination: string;
  operator: string;
  /** Calls between A and B, not counting either. */
  stops: number;
  coaches: number | null;
  /** Late with no estimate yet, so the times shown are the scheduled ones. */
  delayedUnknown: boolean;
  /** A train leaving no earlier gets to B sooner than this one. */
  overtaken: boolean;
}

export interface JourneysResponse {
  from: string;
  to: string;
  generatedAt: number;
  /** True when the Worker has no Darwin key and is serving made-up trains. */
  demo: boolean;
  /** Sorted fastest-arriving first. */
  journeys: Journey[];
}
