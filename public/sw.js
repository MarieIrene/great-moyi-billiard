// Lets the website be installed as an app and shows a helpful page without internet.
// Pages are never saved, so prices stay current and account details stay private.
const CACHE = "moyi-offline-v2";
const OFFLINE = "/offline";
const LOGO = "/logo.webp";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll([OFFLINE, LOGO].map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith("moyi-") && name !== CACHE) await caches.delete(name);
    await self.registration.navigationPreload?.enable();
    await self.clients.claim();
  })());
});

async function openPage(event) {
  try {
    const page = (await event.preloadResponse) || (await fetch(event.request));
    // Keeps the phone number on the offline page up to date.
    event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE)).catch(() => {}));
    return page;
  } catch {
    return (await caches.match(OFFLINE)) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.mode === "navigate") event.respondWith(openPage(event));
  else if (request.url === self.location.origin + LOGO) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(LOGO)) || Response.error()));
  }
});
