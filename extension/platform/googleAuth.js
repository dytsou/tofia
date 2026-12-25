/**
 * Sign-in with the manifest's only scope, drive.file: the extension can reach
 * the files it creates and nothing else in the user's Drive.
 * @type {import("../src/shared/authorized.js").GoogleAuth}
 */
export const googleAuth = {
  async getToken() {
    if (chrome.runtime.getManifest().oauth2.client_id.startsWith("REPLACE_ME")) {
      throw new Error(
        "Google sign-in is not set up: the developer has to add the OAuth client ID to extension/manifest.json (see docs/development.md).",
      );
    }
    const { token } = await chrome.identity.getAuthToken({ interactive: true });
    return token;
  },
  dropToken: (token) => chrome.identity.removeCachedAuthToken({ token }),
};
