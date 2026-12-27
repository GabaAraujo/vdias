importScripts('/js/14-api-http.js');

self.addEventListener('install', function (event) {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname !== '/api' || event.request.method !== 'POST') return;
  event.respondWith(
    event.request.json().then(function (dados) {
      return new Response(JSON.stringify(self.vdiasApiTeste(dados)), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        }
      });
    }).catch(function () {
      return new Response(JSON.stringify({ ok: false, erro: 'Pedido inválido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
    })
  );
});
