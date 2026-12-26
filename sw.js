/* Zombie Waves — service worker.
   Cache do jogo pra abrir offline (modo single). O duo precisa de
   internet (PeerJS/WebRTC), então pedidos de outros domínios passam
   direto pela rede, sem cache. */
const CACHE = "zombie-waves-v3-mobile-1";
const ARQUIVOS = [
  ".",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/armas.js",
  "js/audio.js",
  "js/combate.js",
  "js/dados.js",
  "js/escolhas.js",
  "js/estado.js",
  "js/main.js",
  "js/mundo.js",
  "js/rede.js",
  "js/render.js",
  "js/simulacao.js",
  "js/sprites.js",
  "js/utils.js",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "assets/sprites/folha-sprites.png",
  "assets/sprites/zumbi-menu.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ARQUIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(
        chaves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  /* Navegação: rede primeiro (pega versão nova), cache se offline. */
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then((resp) => {
          const copia = resp.clone();
          caches.open(CACHE).then((c) => c.put("index.html", copia));
          return resp;
        })
        .catch(() => caches.match("index.html"))
    );
    return;
  }
  /* Arquivos do jogo: cache primeiro, rede como reserva. */
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((emCache) =>
      emCache || fetch(e.request).then((resp) => {
        if (resp.ok) {
          const copia = resp.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copia));
        }
        return resp;
      }))
  );
});
