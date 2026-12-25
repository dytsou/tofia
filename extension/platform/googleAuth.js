/**
 * Google sign-in through launchWebAuthFlow. chrome.identity.getAuthToken would be shorter, but it
 * works only in Google Chrome with a signed-in profile: elsewhere Google rejects its request.
 */

/** An OAuth client of the type "Web application". Not a secret. */
const CLIENT_ID = "REPLACE_ME.apps.googleusercontent.com";
/** Reaches the files the extension creates and nothing else in the user's Drive. */
const SCOPE = "https://www.googleapis.com/auth/drive.file";
const STORAGE_KEY = "googleToken";
const EXPIRY_MARGIN_MS = 60_000;

/** @param {boolean} interactive false asks Google for a new token without showing a window */
async function requestToken(interactive) {
  const state = crypto.randomUUID();
  const query = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: chrome.identity.getRedirectURL(),
    response_type: "token",
    scope: SCOPE,
    state,
    ...(!interactive && { prompt: "none" }),
  });
  const redirect = await chrome.identity.launchWebAuthFlow({
    url: `https://accounts.google.com/o/oauth2/v2/auth?${query}`,
    interactive,
  });
  const reply = new URLSearchParams(new URL(redirect).hash.slice(1));
  const token = reply.get("access_token");
  if (!token || reply.get("state") !== state) {
    throw new Error(`Google sign-in failed: ${reply.get("error") ?? "unexpected reply"}`);
  }
  const expiresAt = Date.now() + Number(reply.get("expires_in")) * 1000 - EXPIRY_MARGIN_MS;
  await chrome.storage.session.set({ [STORAGE_KEY]: { token, expiresAt } });
  return token;
}

async function findToken() {
  if (CLIENT_ID.startsWith("REPLACE_ME")) {
    throw new Error(
      "Google sign-in is not set up: the developer has to add the OAuth client ID (see docs/development.md).",
    );
  }
  const { [STORAGE_KEY]: saved } = await chrome.storage.session.get(STORAGE_KEY);
  if (saved?.expiresAt > Date.now()) return saved.token;
  try {
    return await requestToken(false);
  } catch {
    return requestToken(true); // first sign-in, or Google needs the user to choose
  }
}

/** @type {Promise<string> | null} */
let pending = null;

/** @type {import("../src/shared/authorized.js").GoogleAuth} */
export const googleAuth = {
  /** Requests at the same time share one sign-in window. */
  getToken() {
    pending ??= findToken().finally(() => {
      pending = null;
    });
    return pending;
  },
  dropToken: () => chrome.storage.session.remove(STORAGE_KEY),
};
