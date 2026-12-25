import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { withToken } from "../src/shared/authorized.js";

const REDIRECT = "https://extension.chromiumapp.org/";
let session;
let flows;
let answer;
let googleAuth;
let resized;
const listeners = new Set();

beforeEach(async () => {
  session = {};
  flows = [];
  resized = [];
  answer = ({ interactive }) => (interactive ? "access_token=new&expires_in=3600" : "error=login_required");
  globalThis.chrome = {
    windows: {
      getCurrent: async () => ({ left: 100, top: 50, width: 1400, height: 900 }),
      update: async (id, bounds) => resized.push([id, bounds]),
      onCreated: {
        addListener: (listener) => listeners.add(listener),
        removeListener: (listener) => listeners.delete(listener),
      },
    },
    identity: {
      getRedirectURL: () => REDIRECT,
      launchWebAuthFlow: async (details) => {
        flows.push(details.interactive);
        for (const listener of listeners) listener({ id: 7 });
        const state = new URL(details.url).searchParams.get("state");
        return `${REDIRECT}#${answer(details)}&state=${state}`;
      },
    },
    storage: {
      session: {
        get: async (key) => ({ [key]: session[key] }),
        set: async (values) => Object.assign(session, values),
        remove: async (key) => delete session[key],
      },
    },
  };
  ({ googleAuth } = await import("./googleAuth.js"));
});
afterEach(() => {
  mock.restoreAll();
  delete globalThis.chrome;
});

describe("googleAuth", () => {
  it("shows one window for simultaneous first requests, then reuses the token", async () => {
    assert.deepEqual(await Promise.all([googleAuth.getToken(), googleAuth.getToken()]), ["new", "new"]);
    assert.deepEqual(flows, [false, true]);
    assert.equal(await googleAuth.getToken(), "new");
    assert.equal(flows.length, 2);
  });

  it("enlarges its own sign-in window over the practice, and no window after that", async () => {
    await googleAuth.getToken();
    assert.deepEqual(resized, [
      [7, { width: 640, height: 820, left: 480, top: 90, focused: true }],
    ]);
    assert.equal(listeners.size, 0);
  });

  it("checks access without ever showing a window", async () => {
    assert.equal(await googleAuth.hasAccess(), false);
    assert.deepEqual(flows, [false]);
    await googleAuth.getToken();
    assert.equal(await googleAuth.hasAccess(), true);
  });

  it("renews an expired token without a window", async () => {
    session.googleToken = { token: "old", expiresAt: 0 };
    answer = () => "access_token=renewed&expires_in=3600";
    assert.equal(await googleAuth.getToken(), "renewed");
    assert.deepEqual(flows, [false]);
  });

  it("renews once when Google rejects a saved token", async () => {
    session.googleToken = { token: "revoked", expiresAt: Infinity };
    const res = await withToken(googleAuth, async (token) =>
      new Response("", { status: token === "new" ? 200 : 401 }),
    );
    assert.equal(res.status, 200);
  });

  it("reports a refusal and does not accept a reply with a foreign state", async () => {
    answer = () => "error=access_denied";
    await assert.rejects(googleAuth.getToken(), /access_denied/);
    answer = () => "access_token=stolen&expires_in=3600&state=other";
    await assert.rejects(googleAuth.getToken(), /unexpected reply/);
    assert.equal(session.googleToken, undefined);
  });
});
