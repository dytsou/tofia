import { describeFailure, withToken } from "../src/shared/authorized.js";
import { googleAuth } from "./googleAuth.js";

/**
 * Call a Google API as JSON: POST with a body, GET without.
 * @returns {Promise<any>} rejects with an Error that has the HTTP `status`
 */
export async function googleRequest(service, url, body) {
  const res = await withToken(googleAuth, (token) =>
    fetch(url, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    }),
  );
  if (res.ok) return res.json();
  throw Object.assign(new Error(await describeFailure(service, res)), { status: res.status });
}
