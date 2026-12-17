import { fetchBoard, parseBoard } from "./darwin";
import { demoJourneys } from "./demo";
import { rankJourneys } from "./journeys";
import type { JourneysResponse } from "./types";

interface Env {
  DARWIN_BASE_URL: string;
  DARWIN_API_KEY?: string;
  /** Per-client bucket: stops one caller hammering the API. */
  CLIENT_LIMITER: RateLimit;
  /** Shared bucket for calls that reach Darwin, however many clients are asking. */
  DARWIN_LIMITER: RateLimit;
}

const CACHE_SECONDS = 15;
const CRS = /^[A-Z]{3}$/;

function json(body: unknown, status = 200, cacheSeconds = 0): Response {
  return Response.json(body, {
    status,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": cacheSeconds ? `public, max-age=${cacheSeconds}` : "no-store",
    },
  });
}

function tooMany(message: string): Response {
  const response = json({ error: message }, 429);
  response.headers.set("Retry-After", "30");
  return response;
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
    if (url.pathname !== "/journeys") return json({ error: "Not found" }, 404);

    const from = url.searchParams.get("from")?.toUpperCase() ?? "";
    const to = url.searchParams.get("to")?.toUpperCase() ?? "";
    if (!CRS.test(from) || !CRS.test(to) || from === to) {
      return json({ error: "from and to must be two different 3-letter station codes" }, 400);
    }

    const client = request.headers.get("CF-Connecting-IP") ?? "unknown";
    if (!(await env.CLIENT_LIMITER.limit({ key: client })).success) {
      return tooMany("Too many requests, slow down");
    }

    const now = Date.now();
    if (!env.DARWIN_API_KEY) {
      const body: JourneysResponse = {
        from,
        to,
        generatedAt: now,
        demo: true,
        journeys: rankJourneys(demoJourneys(now), now),
      };
      return json(body);
    }

    // Everyone asking about the same pair shares one Darwin call per cache window.
    // The key is rebuilt from the validated codes so extra query params can't bust the cache.
    const cacheKey = new Request(`${url.origin}/journeys?from=${from}&to=${to}`);
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached;

    // Cache misses are the only requests that cost a Darwin call, so they share one budget.
    if (!(await env.DARWIN_LIMITER.limit({ key: "darwin" })).success) {
      return tooMany("Busy right now, try again shortly");
    }

    let board;
    try {
      board = await fetchBoard(env.DARWIN_BASE_URL, env.DARWIN_API_KEY, from, to);
    } catch (error) {
      console.error(error);
      return json({ error: "Live train data is unavailable right now" }, 502);
    }
    const body: JourneysResponse = {
      from,
      to,
      generatedAt: now,
      demo: false,
      journeys: rankJourneys(parseBoard(board, to, now), now),
    };
    const response = json(body, 200, CACHE_SECONDS);
    ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
    return response;
  },
} satisfies ExportedHandler<Env>;
