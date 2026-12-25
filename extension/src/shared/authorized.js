/** @typedef {{ getToken: () => Promise<string>, dropToken: (token: string) => unknown }} GoogleAuth */

/**
 * Send with a Google token, renewing it once if Google rejects it.
 * @param {GoogleAuth} auth
 * @param {(token: string) => Promise<Response>} send
 */
export async function withToken(auth, send) {
  const token = await auth.getToken();
  const res = await send(token);
  if (res.status !== 401) return res;
  await auth.dropToken(token);
  return send(await auth.getToken());
}

/** @param {string} service @param {Response} res */
export async function describeFailure(service, res) {
  const body = await res.json().catch(() => null);
  return `${service} HTTP ${res.status}: ${body?.error?.message ?? "unknown error"}`;
}
