/**
 * Google sign-in through launchWebAuthFlow. chrome.identity.getAuthToken would be shorter, but it
 * works only in Google Chrome with a signed-in profile: elsewhere Google rejects its request.
 */

/** An OAuth client of the type "Web application". Not a secret. */
const CLIENT_ID = "15996603847-ti5usdt03r94p9bv14fhi6sumtcsvp89.apps.googleusercontent.com";
/** Reaches the files the extension creates and nothing else in the user's Drive. */
const SCOPE = "https://www.googleapis.com/auth/drive.file";
const STORAGE_KEY = "googleToken";
const EXPIRY_MARGIN_MS = 60_000;

/**
 * Chrome opens the sign-in window small and off to the side, with no option for its size.
 * This enlarges it, over the middle of the practice window.
 */
async function enlarge(signInWindow: chrome.windows.Window, practiceWindow: chrome.windows.Window) {
  const outer = practiceWindow as Record<"left" | "top" | "width" | "height", number>;
  const width = Math.min(640, outer.width);
  const height = Math.min(820, outer.height);
  const left = outer.left + Math.round((outer.width - width) / 2);
  const top = outer.top + Math.round((outer.height - height) / 2);
  const bounds = { width, height, left, top, focused: true };
  // Signing in works at any size, so a refused size must not stop it.
  await chrome.windows.update(signInWindow.id!, bounds).catch(console.warn);
}

async function launchFlow(details: chrome.identity.WebAuthFlowDetails) {
  if (!details.interactive) return chrome.identity.launchWebAuthFlow(details);
  const practiceWindow = await chrome.windows.getCurrent();
  const onCreated = (created: chrome.windows.Window) => enlarge(created, practiceWindow);
  chrome.windows.onCreated.addListener(onCreated);
  try {
    return await chrome.identity.launchWebAuthFlow(details);
  } finally {
    chrome.windows.onCreated.removeListener(onCreated);
  }
}

/** `interactive` false asks Google for a new token without showing a window. */
async function requestToken(interactive: boolean) {
  const state = crypto.randomUUID();
  const query = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: chrome.identity.getRedirectURL(),
    response_type: "token",
    scope: SCOPE,
    state,
    ...(!interactive && { prompt: "none" }),
  });
  const redirect = await launchFlow({
    url: `https://accounts.google.com/o/oauth2/v2/auth?${query}`,
    interactive,
  });
  if (!redirect) throw new Error("Google sign-in failed: no reply");
  const reply = new URLSearchParams(new URL(redirect).hash.slice(1));
  const token = reply.get("access_token");
  if (!token || reply.get("state") !== state) {
    throw new Error(`Google sign-in failed: ${reply.get("error") ?? "unexpected reply"}`);
  }
  const expiresAt = Date.now() + Number(reply.get("expires_in")) * 1000 - EXPIRY_MARGIN_MS;
  await chrome.storage.session.set({ [STORAGE_KEY]: { token, expiresAt } });
  return token;
}

async function findToken(mayShowWindow = true): Promise<string> {
  const { [STORAGE_KEY]: saved } = await chrome.storage.session.get<{
    [STORAGE_KEY]?: { token: string; expiresAt: number };
  }>(STORAGE_KEY);
  if (saved && saved.expiresAt > Date.now()) return saved.token;
  try {
    return await requestToken(false);
  } catch (e) {
    if (!mayShowWindow) throw e;
    return requestToken(true); // first sign-in, or Google needs the user to choose
  }
}

let pending: Promise<string> | null = null;

export const googleAuth = {
  /** Requests at the same time share one sign-in window. */
  getToken() {
    pending ??= findToken().finally(() => {
      pending = null;
    });
    return pending;
  },
  /** Whether a token is there or can be had without showing a window. */
  async hasAccess() {
    try {
      await findToken(false);
      return true;
    } catch {
      return false;
    }
  },
  dropToken: () => chrome.storage.session.remove(STORAGE_KEY),
};
