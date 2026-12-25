export interface GoogleAuth {
  getToken: () => Promise<string>;
  dropToken: (token: string) => unknown;
}

/** Send with a Google token, renewing it once if Google rejects it. */
export async function withToken(auth: GoogleAuth, send: (token: string) => Promise<Response>) {
  const token = await auth.getToken();
  const res = await send(token);
  if (res.status !== 401) return res;
  await auth.dropToken(token);
  return send(await auth.getToken());
}

export async function describeFailure(service: string, res: Response) {
  const body = await res.json().catch(() => null);
  return `${service} HTTP ${res.status}: ${body?.error?.message ?? "unknown error"}`;
}
