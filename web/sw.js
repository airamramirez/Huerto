// Service worker: guarda los archivos de la app para que abra aunque no haya cobertura.
// Los datos no pasan por aquí: los guarda js/datos.js en el móvil y los sincroniza con la hoja.
// Sube la versión cuando cambies archivos de la app para forzar la actualización.
const CACHE = "huerto-v2";
const ARCHIVOS = ["./", "index.html", "manifest.webmanifest", "js/cultivos.js", "js/riego.js", "js/datos.js",
                  "js/demo.js", "icons/icono-180.png", "icons/icono-192.png", "icons/icono.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Red primero (para tener siempre la última versión) y, si no hay conexión, la copia guardada.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    }).catch(async () => (await caches.match(req)) || (req.mode === "navigate" && caches.match("index.html")) || Response.error())
  );
});
