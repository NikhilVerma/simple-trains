import { fetchBoard, parseBoard } from "./darwin";
import { demoJourneys } from "./demo";
import { rankJourneys } from "./journeys";
import type { JourneysResponse } from "./types";

interface Env {
  DARWIN_BASE_URL: string;
  DARWIN_API_KEY?: string;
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

async function journeys(url: URL, env: Env): Promise<Response> {
  const from = url.searchParams.get("from")?.toUpperCase() ?? "";
  const to = url.searchParams.get("to")?.toUpperCase() ?? "";
  if (!CRS.test(from) || !CRS.test(to) || from === to) {
    return json({ error: "from and to must be two different 3-letter station codes" }, 400);
  }

  if (!env.DARWIN_API_KEY) {
    const now = Date.now();
    const body: JourneysResponse = {
      from,
      to,
      generatedAt: now,
      demo: true,
      journeys: rankJourneys(demoJourneys(now), now),
    };
    return json(body);
  }

  let board;
  try {
    board = await fetchBoard(env.DARWIN_BASE_URL, env.DARWIN_API_KEY, from, to);
  } catch (error) {
    console.error(error);
    return json({ error: "Live train data is unavailable right now" }, 502);
  }
  const now = Date.now();
  const body: JourneysResponse = {
    from,
    to,
    generatedAt: now,
    demo: false,
    journeys: rankJourneys(parseBoard(board, to, now), now),
  };
  return json(body, 200, CACHE_SECONDS);
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
    if (url.pathname !== "/journeys") return json({ error: "Not found" }, 404);

    // Everyone asking about the same pair shares one Darwin call per cache window.
    const cacheKey = new Request(url.toString());
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached;
    const response = await journeys(url, env);
    if (response.ok && response.headers.get("Cache-Control") !== "no-store") {
      ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
    }
    return response;
  },
} satisfies ExportedHandler<Env>;
