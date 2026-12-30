/* Le programme sans réseau. Portée : /programme/ seulement, le reste du site n'est pas concerné.
   Règle : la page et les données viennent d'abord du réseau (toujours à jour), la copie ne sert que si le réseau manque.
   Jamais gardé : la billetterie, les mesures d'audience, les vidéos.
   Pour tout arrêter un jour : remplacer ce fichier par les deux lignes « Arrêt définitif » du bas. */
var CACHE = 'flore-programme-8', PAGE = '/programme/';
var PIECES = ['/assets/logo-flore-black.png', '/assets/logo-flore-white.png', '/assets/fait-main/grain-fin.png?v=3', '/assets/fait-main/signes.svg', '/programme/img/nappe-s.webp', '/programme/img/causeries-s.webp', '/programme/img/estl-s.webp', '/programme/img/kristina-moe-hals-s.webp', '/programme/img/rayann-s.webp', '/programme/img/margo-s.webp', '/programme/img/lily-s.webp', '/assets/data/artistes.json', '/assets/data/talks.json', '/assets/data/exposants.json'];
var ESSAI = /^(localhost|127\.0\.0\.1)$/.test(self.location.hostname);   /* sur l'ordinateur d'essai, le réseau d'abord : un style en cours de travail n'est jamais figé */
var PHOTOS = /^https:\/\/(enjoylife\.b-cdn\.net\/Flore\/|i\.ytimg\.com\/vi\/)/;

self.addEventListener('install', function (e) {
  /* on range la page, puis tout ce qu'elle appelle (styles, scripts, polices, images, plan), sans jamais bloquer si une pièce manque */
  e.waitUntil(caches.open(CACHE).then(function (c) {
    var ajoute = function (u) { return c.add(u).catch(function () {}); };
    return fetch(PAGE, { cache: 'no-cache' }).then(function (r) { return r.text(); }).then(function (t) {
      var l = PIECES.slice(), m, re = /(?:src|href)="(\/(?:assets|programme|legal)[^"]*\.(?:css|js|webp|png|svg|woff2|webmanifest)(?:\?[^"]*)?)"/g, v = (/programme\.js\?v=(\w+)/.exec(t) || [])[1], plan = '/programme/plan.js?v=' + v;
      while ((m = re.exec(t))) if (l.indexOf(m[1]) < 0) l.push(m[1]);
      return Promise.all([c.put(PAGE, new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })), ajoute(plan)].concat(l.map(ajoute)))
        .then(function () { return c.match(plan); }).then(function (r) { return r ? r.text() : ''; }).then(function (j) { var p = /PLAN_SRC = '([^']+)'/.exec(j); return p && ajoute(p[1]); });
    });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.map(function (n) { return n.indexOf('flore-programme-') === 0 && n !== CACHE && caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});
function range(cle, r) { if (r && (r.ok || r.type === 'opaque')) { var k = r.clone(); caches.open(CACHE).then(function (c) { c.put(cle, k); }); } return r; }
function copie(cle, sansVersion) { return caches.open(CACHE).then(function (c) { return c.match(cle, { ignoreSearch: !!sansVersion }); }); }
function patience(req, ms) { return new Promise(function (ok, ko) { var t = setTimeout(ko, ms); fetch(req).then(function (r) { clearTimeout(t); ok(r); }, function (x) { clearTimeout(t); ko(x); }); }); }

self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin !== location.origin) { if (PHOTOS.test(r.url)) e.respondWith(copie(r.url).then(function (c) { return c || fetch(r).then(function (x) { return range(r.url, x); }); })); return; }
  if (r.mode === 'navigate') { if (u.pathname === PAGE) e.respondWith(patience(r, 6000).then(function (x) { return range(PAGE, x); }).catch(function () { return copie(PAGE).then(function (c) { return c || fetch(r); }); })); return; }
  if (/^\/assets\/data\/(artistes|talks|exposants)\.json$/.test(u.pathname)) { e.respondWith(patience(r, 6000).then(function (x) { return range(u.pathname, x); }).catch(function () { return copie(u.pathname).then(function (c) { return c || Response.error(); }); })); return; }
  if (/^\/(assets|programme)\//.test(u.pathname) || u.pathname === '/legal.js') e.respondWith(copie(r.url).then(function (c) {
    if (c && u.search && !ESSAI) return c;                                    /* fichier versionné : la copie est la bonne */
    return fetch(r).then(function (x) { return range(r.url, x); }).catch(function () { return c || copie(r.url, true).then(function (d) { return d || Response.error(); }); });
  }));
});
/* Arrêt définitif :
   self.addEventListener('install', function () { self.skipWaiting(); });
   self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.map(function (n) { return n.indexOf('flore-programme-') === 0 && caches.delete(n); })); }).then(function () { return self.registration.unregister(); })); }); */
