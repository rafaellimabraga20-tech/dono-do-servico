/* Faz o aplicativo abrir sem internet. Mudou algum arquivo: aumente a versão. */
var V = "dds-7", ARQ = ["app/", "encerrado.html", "js/chave.js", "app/app.css", "app/app.js", "app/teste.js", "css/base.css", "js/icones.js", "js/catalogo.js", "js/orcamento.js", "js/dados.js", "js/pdf.js", "manifest.webmanifest", "marca/app-192.png", "marca/logo-128.webp", "marca/logo-512.webp", "fontes/Montserrat-800-latin.woff2", "fontes/Figtree.woff"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(ARQ.map(function (u) { return new Request(u, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf("dds-") === 0 && n !== V; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url); if (e.request.method !== "GET" || e.request.cache === "no-store" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) { if (r.ok) { var c = r.clone(); caches.open(V).then(function (k) { k.put(e.request, c); }); } return r; }).catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || (e.request.mode === "navigate" ? caches.match("app/") : Response.error()); }); }));
});
