const CACHE = "edilan-foundation-093";
const assets = [
  "./index.html",
  "./manifest.json",
  "./styles/app.css",
  "./src/data/campaign.js",
  "./src/data/reference.js",
  "./src/data/foundry.js",
  "./src/data/expansion.js",
  "./src/core/dom.js",
  "./src/core/schema.js",
  "./src/services/storage.js",
  "./src/services/backups.js",
  "./src/services/account.js",
  "./src/services/sync.js",
  "./src/data/spells.js",
  "./src/features/loot.js",
  "./src/features/encounters.js",
  "./src/features/merchants.js",
  "./src/features/economy.js",
  "./src/features/catalog.js",
  "./src/features/commerce.js",
  "./src/features/shops.js",
  "./src/features/sessions.js",
  "./src/core/router.js",
  "./src/main.js",
];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(assets))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("edilan-foundation-") && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    new URL(e.request.url).origin === location.origin
  )
    e.respondWith(
      fetch(e.request).catch(() =>
        caches
          .match(e.request)
          .then(
            (r) =>
              r ||
              (e.request.mode === "navigate"
                ? caches.match("./index.html")
                : Response.error()),
          ),
      ),
    );
});
