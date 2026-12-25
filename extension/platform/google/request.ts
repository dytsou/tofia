import { describeFailure, withToken } from "../../src/shared/authorized";
import { googleAuth } from "./auth";

export class GoogleError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const hasStatus = (e: unknown, status: number): e is GoogleError =>
  e instanceof GoogleError && e.status === status;

/**
 * Call a Google API as JSON. By default POST with a body and GET without.
 * Rejects with a GoogleError when Google refuses.
 */
export async function googleRequest(
  service: string,
  url: string,
  body?: object,
  method = body ? "POST" : "GET",
): Promise<any> {
  const res = await withToken(googleAuth, (token) =>
    fetch(url, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    }),
  );
  if (res.ok) return res.json();
  throw new GoogleError(await describeFailure(service, res), res.status);
}
