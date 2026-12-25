import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { withToken } from "../src/shared/authorized.js";

const REDIRECT = "https://extension.chromiumapp.org/";
let session;
let flows;
let answer;
let googleAuth;

beforeEach(async () => {
  session = {};
  flows = [];
  answer = ({ interactive }) => (interactive ? "access_token=new&expires_in=3600" : "error=login_required");
  globalThis.chrome = {
    identity: {
      getRedirectURL: () => REDIRECT,
      launchWebAuthFlow: async (details) => {
        flows.push(details.interactive);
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
