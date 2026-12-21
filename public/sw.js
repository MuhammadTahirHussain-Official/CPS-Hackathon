// Pages: newest first, saved copy when offline. Versioned files and the label reader: saved copy first.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  const ours = url.origin === location.origin;
  if (request.method !== "GET" || url.pathname.includes("/api/") || !(ours || url.host === "cdn.jsdelivr.net")) return;

  const fresh = async () => {
    const res = await fetch(request);
    if (res.ok) (await caches.open("sayback")).put(request, res.clone());
    return res;
  };
  const saved = () => caches.match(request, { ignoreSearch: request.mode === "navigate" });
  const lasting = !ours || url.pathname.includes("/_next/static/");
  e.respondWith(lasting ? saved().then((r) => r ?? fresh()) : fresh().catch(async () => (await saved()) ?? Response.error()));
});
