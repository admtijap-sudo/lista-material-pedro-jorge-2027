// Service worker da Lista do Pedro Jorge.
// Cacheia só o "app shell" (página, manifest e ícones) para abrir rápido e
// funcionar offline. O estado (/api/state) NUNCA é cacheado: marcações
// vêm sempre da rede, para ninguém ver lista desatualizada.
const CACHE = "lista-pedro-jorge-v4";
const SHELL = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.webp",
  "/icon-maskable-512.webp",
  "/apple-touch-icon.png",
  "/favicon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // API e qualquer escrita: sempre rede, sem cache.
  if (event.request.method !== "GET" || url.pathname.startsWith("/api/")) return;
  // Navegação: rede primeiro (pega versão nova do site), cache como reserva offline.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put("/index.html", copy));
          return res;
        })
        .catch(() => caches.match("/index.html"))
    );
    return;
  }
  // Estáticos (ícones, manifest): cache primeiro, rede como reserva.
  event.respondWith(
    caches.match(event.request).then((hit) => hit || fetch(event.request))
  );
});
