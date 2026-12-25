/** The part of fetch() the app uses, on GM_xmlhttpRequest so the page's CSP and CORS do not apply. */
export function gmFetch(url, { method = "GET", headers, body, signal } = {}) {
  return new Promise((resolve, reject) => {
    const request = GM_xmlhttpRequest({
      method,
      url,
      headers,
      data: body,
      onload: (res) => resolve(new Response(res.responseText, { status: res.status })),
      onerror: () => reject(new Error("Network error")),
    });
    signal?.addEventListener("abort", () => {
      request.abort();
      reject(signal.reason);
    });
  });
}
