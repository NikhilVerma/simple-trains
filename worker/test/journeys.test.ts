import { describe, expect, it } from "vitest";
import { parseBoard, type DarwinBoard } from "../src/darwin";
import { rankJourneys, resolveClock } from "../src/journeys";

// 09:42 GMT on a winter day, so UK wall-clock equals UTC.
const NOW = Date.parse("2026-12-17T09:42:00Z");
const at = (hhmm: string) => Date.parse(`2026-12-17T${hhmm}:00Z`);

const board: DarwinBoard = {
  trainServices: [
    {
      serviceID: "stopper",
      std: "09:45",
      etd: "On time",
      platform: "1",
      operator: "Great Northern",
      length: 6,
      destination: [{ locationName: "Moorgate" }],
      subsequentCallingPoints: [
        {
          callingPoint: [
            { crs: "KBW", st: "09:49", et: "On time" },
            { crs: "WGC", st: "09:56", et: "On time" },
            { crs: "FPK", st: "10:25", et: "On time" },
            { crs: "MOG", st: "10:40", et: "On time" },
          ],
        },
      ],
    },
    {
      serviceID: "fast",
      std: "09:50",
      etd: "09:53",
      platform: "2",
      operator: "Thameslink",
      destination: [{ locationName: "Brighton" }],
      subsequentCallingPoints: [
        { callingPoint: [{ crs: "FPK", st: "10:10", et: "10:13" }] },
      ],
    },
    {
      serviceID: "cancelled",
      std: "09:55",
      etd: "Cancelled",
      isCancelled: true,
      subsequentCallingPoints: [{ callingPoint: [{ crs: "FPK", st: "10:15" }] }],
    },
    {
      serviceID: "gone",
      std: "09:38",
      etd: "09:39",
      subsequentCallingPoints: [{ callingPoint: [{ crs: "FPK", st: "10:00", et: "10:01" }] }],
    },
    {
      serviceID: "skips-b",
      std: "09:58",
      etd: "On time",
      subsequentCallingPoints: [
        { callingPoint: [{ crs: "FPK", st: "10:20", et: "Cancelled", isCancelled: true }] },
      ],
    },
  ],
};

describe("resolveClock", () => {
  it("pins a time to today", () => {
    expect(resolveClock("09:53", NOW)).toBe(at("09:53"));
  });

  it("rolls past midnight", () => {
    const lateEvening = Date.parse("2026-12-17T23:50:00Z");
    expect(resolveClock("00:05", lateEvening)).toBe(Date.parse("2026-12-18T00:05:00Z"));
  });

  it("uses UK wall-clock time in summer", () => {
    const summer = Date.parse("2026-07-01T08:42:00Z"); // 09:42 BST
    expect(resolveClock("09:53", summer)).toBe(Date.parse("2026-07-01T08:53:00Z"));
  });

  it("rejects estimate words", () => {
    expect(resolveClock("On time", NOW)).toBeNull();
  });
});

describe("parseBoard + rankJourneys", () => {
  const ranked = rankJourneys(parseBoard(board, "FPK", NOW), NOW);

  it("keeps only trains you can still catch that call at B", () => {
    expect(ranked.map((j) => j.id)).toEqual(["fast", "stopper"]);
  });

  it("puts the earliest arrival first even though it leaves later", () => {
    expect(ranked[0]).toMatchObject({
      id: "fast",
      platform: "2",
      scheduledDeparture: at("09:50"),
      departure: at("09:53"),
      arrival: at("10:13"),
      stops: 0,
      overtaken: false,
    });
  });

  it("marks the slower earlier train as overtaken", () => {
    expect(ranked[1]).toMatchObject({ id: "stopper", stops: 2, coaches: 6, overtaken: true });
  });
});
