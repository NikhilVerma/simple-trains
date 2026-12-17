import type { JourneysResponse } from "../../worker/src/types";

export type { Journey, JourneysResponse } from "../../worker/src/types";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8787";

export async function fetchJourneys(from: string, to: string): Promise<JourneysResponse> {
  const response = await fetch(`${API_URL}/journeys?from=${from}&to=${to}`);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Something went wrong");
  return body;
}
