/* FLORE, immersion : la salle qui fleurit, l'herbe qu'on écarte entre deux pages, le vent. Rien d'indispensable, tout arrive après la page et le bouton d'achat.
   Appelé par fait-main.js une fois la page chargée. Pour tout retirer : y enlever la ligne « IMMERSION ». */
(function () {
  var d = document, w = window, h = d.documentElement, cx = navigator.connection || {};
  if (w.matchMedia('(prefers-reduced-motion:reduce)').matches || cx.saveData || /2g/.test(cx.effectiveType || '')) return;
  var ICI = '/assets/immersion/', S = d.querySelector('.fi-salle'), P1 = d.querySelector('.hero .foule'); /* la salle : accueil seulement ; le vent : là où un premier écran a des marguerites */
  function charge(f) { if (d.readyState == 'complete') f(); else w.addEventListener('load', f); }

  /* ---------- 0. Rien ne se charge avant le premier défilement, et la billetterie passe avant tout ----------
     Tant que le tiroir est ouvert, aucune image n'est demandée ; celles qui arrivaient sont arrêtées puis reprises après. */
  var attente = [], enCours = [];
  function defile(f) { if (attente) attente.push(f); else f(); }
  if (!P1 || w.scrollY > 3) attente = 0; else w.addEventListener('scroll', function go() { if (w.scrollY < 4) return; w.removeEventListener('scroll', go); var L = attente; attente = 0; L.forEach(function (f) { f(); }); }, { passive: true });
  function ouvert() { return !!d.querySelector('#ticketDrawer.open'); }
  d.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-open-drawer]')) enCours.forEach(function (c) { c.abort(); }); }, true);
  function prendreFichier(u) {
    return new Promise(function (ok, non) { (function essai() {
      if (ouvert()) return setTimeout(essai, 400); var c = new AbortController(), fini = function () { enCours.splice(enCours.indexOf(c), 1); }; enCours.push(c);
      fetch(u, { priority: 'low', signal: c.signal }).then(function (r) { if (!r.ok) throw 0; return r.blob().then(function (b) { fini(); ok(new Response(b)); }); }).catch(function (e) { fini(); if (e && e.name == 'AbortError') setTimeout(essai, 700); else non(e); });
    })(); });
  }

  /* ---------- 1. Le passage : on écarte l'herbe pour entrer dans la page suivante ---------- */
  var IMG = { a: ['herbe-1', .532], f: ['fleur', .389] }, pret = 0, herbe = null, parti = 0, fin, non = d.getElementById('fi-non') || d.createElement('style');
  /* hors d'un clic qui a droit à l'herbe (billetterie, retour, page lente), le navigateur ne prépare aucun effet : rien à attendre */
  non.textContent = '@view-transition{navigation:none}';
  function ranger() { clearTimeout(fin); non.disabled = false; if (herbe) { herbe.remove(); herbe = null; } parti = 0; }
  function semer(x) {
    ranger();
    var L = innerWidth, H = innerHeight, T = Math.min(560, Math.max(H * .52, 340)), k = Math.max(1, (w.devicePixelRatio || 1) / 1.25), pas = T * .532 * (L < 700 ? .34 : .4), n = Math.min(16, Math.ceil(L / pas) + 1), P = [], i;
    for (i = 0; i < n; i++) P.push({ c: (i + .5) * L / n, t: T * (i % 2 ? .84 : 1), q: 'a', z: i % 2, m: i % 4 > 1 });
    /* une marguerite, jamais au même endroit : de l'autre côté du doigt */
    P.push({ c: x < L / 2 ? Math.min(L * .9, x + L * .42) : Math.max(L * .1, x - L * .42), t: T * 1.06, q: 'f', z: 0, m: x > L / 2 });
    P.slice().sort(function (a, b) { return Math.abs(a.c - x) - Math.abs(b.c - x); }).forEach(function (o, i) { o.n = 'fi' + i; });
    herbe = d.createElement('div'); herbe.className = 'fi-herbe'; herbe.setAttribute('aria-hidden', 'true');
    P.sort(function (a, b) { return a.z - b.z; }).forEach(function (o) {
      var e = d.createElement('i'), s = e.style, I = IMG[o.q], ht = o.t / k, lg = ht * I[1];
      s.cssText = 'left:' + (o.c - lg / 2) + 'px;width:' + lg + 'px;height:' + ht + 'px;transform:scale(' + k + ')';
      e.innerHTML = '<b style="background-image:url(' + I[3] + ')' + (o.m ? ';transform:scaleX(-1)' : '') + '"></b>';
      s.viewTransitionName = o.n; s.viewTransitionClass = o.c < x ? 'fi-g' : 'fi-d';
      herbe.appendChild(e);
    });
    herbe.style.translate = '0 100%'; d.body.appendChild(herbe);
  }
  /* le lien mène-t-il à une autre page du nouveau site ? Dans le doute, aucun effet : la page s'ouvre normalement.
     Jamais vers la billetterie, le programme, un document, un autre site, un nouvel onglet, ou une page restée dans l'ancien style. */
  var OUI = /^\/(|a-propos|ain|artistes(\/[\w-]+)?|benevoles|bourgenbresse(\/estl)?|causeries|club-influence|confidentialite|devenir-partenaire|dossier|en-bref|enfant-coeliaque|exposants|faq|hebergement|infos-pratiques|noel|partenaires|presse|sans-gluten-sans-lactose|venir-de-suisse|en|deutschland|espana|italia)\/?$/;
  function lien(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target && a.target != '_self' || a.hasAttribute('download') || a.origin != location.origin || a.pathname == location.pathname || !OUI.test(a.pathname) || a.hash == '#billetterie' || a.closest('[data-open-drawer]')) return null;
    return a;
  }
  if ('onpageswap' in w && 'startViewTransition' in d && !/3g/.test(cx.effectiveType || '') && !(cx.downlink && cx.downlink < 1.2) && !(cx.rtt > 350) && !(navigator.deviceMemory < 4)) {
    charge(function () {
      if (!non.parentNode) setTimeout(function () { d.head.appendChild(non); }, 1200);
      defile(function () { Object.keys(IMG).forEach(function (k) { prendreFichier(ICI + IMG[k][0] + '.avif').then(function (r) { return r.blob(); }).then(function (b) { var i = new Image(); IMG[k][2] = i; i.src = IMG[k][3] = URL.createObjectURL(b); return i.decode(); }).then(function () { pret++; }, function () {}); }); });
    });
    d.addEventListener('pointerdown', function (e) { if (pret == 2 && !e.button && lien(e)) { semer(e.clientX); fin = setTimeout(ranger, 1500); } }, { passive: true });
    w.addEventListener('click', function (e) {
      if (pret < 2 || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !lien(e)) return ranger();
      if (!herbe) semer(e.clientX || innerWidth / 2);
      parti = 1; non.disabled = true; clearTimeout(fin); fin = setTimeout(function () { /* page suivante lente : l'herbe se retire, plus aucun effet */
        parti = 0; non.disabled = false; if (herbe) herbe.animate({ translate: '0 ' + innerHeight * .56 + 'px' }, { duration: 160, easing: 'ease-in', fill: 'forwards' }).onfinish = ranger;
      }, 300);
      herbe.animate([{ translate: '0 ' + innerHeight * .56 + 'px' }, { translate: '0 ' + innerHeight * .042 + 'px' }], { duration: 130, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
    });
    w.addEventListener('pageswap', function (e) {
      var t = e.viewTransition, rien = function () {}; if (!t) return; if (t.types) t.types.add('fi'); t.ready.catch(rien); t.finished.catch(rien); if (t.updateCallbackDone) t.updateCallbackDone.catch(rien);
      if (!herbe || !parti) return t.skipTransition();
      herbe.getAnimations().forEach(function (a) { a.cancel(); }); herbe.style.translate = 'none';
    });
    w.addEventListener('pagehide', ranger);
  }

  /* ---------- 2. Le vent : ce qui pousse se couche quand on défile vite, s'écarte au passage de la souris ---------- */
  var plantes = [], vu = [], vent = 0, sy = w.scrollY, st = 0, mx = -1e4, my = 0, mv = 0, tourne = 0, avant = 0;
  function planter() {
    d.querySelectorAll('.foule>.dan,.ronde>.dan,.hero .herbe,.hero .touffe,[data-vent]').forEach(function (e) {
      if (e.fiv) return; e.fiv = 1; var o = { e: e, a: 0, v: 0, r: .75 + Math.random() * .5, tige: 0 };
      plantes.push(o); oeil && oeil.observe(e);
    });
  }
  var oeil = 'IntersectionObserver' in w && new IntersectionObserver(function (L) { L.forEach(function (x) { plantes.forEach(function (o) { if (o.e == x.target) { o.vu = x.isIntersecting; o.b = x.boundingClientRect; o.y0 = w.scrollY; } }); }); }, { threshold: [0, .5, 1] });
  function poser(o) {
    var g = o.e.querySelectorAll('.sg');
    if (g.length) for (var i = 0; i < g.length; i++) g[i].style.rotate = (o.a * (.16 + i * .1)).toFixed(2) + 'deg';
    else o.e.style.setProperty('--v', (-o.a * .8).toFixed(2) + 'deg');
  }
  function souffle(t) {
    var dt = Math.min(.034, (t - avant) / 1000 || .016), actif = Math.abs(vent) > .05 || mv > .05; avant = t; vent *= Math.pow(.02, dt); mv *= Math.pow(.05, dt);
    plantes.forEach(function (o) {
      if (!o.vu) return; var c = vent * o.r;
      if (mv > .05) { var x = o.b.left + o.b.width / 2 - mx, y = Math.max(0, Math.abs(o.b.top - (w.scrollY - o.y0) + o.b.height * .4 - my) - o.b.height * .4), q = Math.hypot(x, y), R = 90 + o.b.width * .3; if (o.b.width < innerWidth * .5 && q < R) c += (x < 0 ? -1 : 1) * (1 - q / R) * 24 * Math.min(1, mv); }
      o.v += ((c - o.a) * 70 * o.r - o.v * 7.5) * dt; o.a += o.v * dt; if (Math.abs(o.a) > .04 || Math.abs(o.v) > .4) actif = 1; else if (!actif) o.a = o.v = 0;
      poser(o);
    });
    tourne = actif ? requestAnimationFrame(souffle) : 0;
  }
  function lever() { if (!tourne) { avant = performance.now(); tourne = requestAnimationFrame(souffle); } }
  if (P1) charge(function () { setTimeout(function () {
    planter(); if (!plantes.length) return;
    w.addEventListener('scroll', function () { var n = performance.now(), v = (w.scrollY - sy) / Math.max(8, n - st); if (n - st < 200 && Math.abs(v) > .6) { vent = Math.max(-26, Math.min(26, vent + v * 2.4)); lever(); } sy = w.scrollY; st = n; }, { passive: true });
    if (w.matchMedia('(hover:hover) and (pointer:fine)').matches) d.addEventListener('pointermove', function (e) { mv = Math.min(1.4, mv + Math.hypot(e.movementX, e.movementY) / 60); mx = e.clientX; my = e.clientY; if (mv > .15) lever(); }, { passive: true });
  }, 900); });

  /* ---------- 3. La salle qui fleurit : allumée dès le premier regard. L'herbe avance, puis chaque marguerite se lève et s'ouvre, une fois, en moins de trois secondes ----------
     Le défilement n'est jamais retenu. Tant que tout n'est pas arrivé, la salle reste entière, allumée ; elle ne montre jamais un état à moitié chargé. */
  var lente = /3g/.test(cx.effectiveType || '') || cx.downlink && cx.downlink < 1.2;
  if (S && S.dataset.images && !lente && w.createImageBitmap && w.fetch && w.AbortController && 'IntersectionObserver' in w) {
    h.classList.add('fi-js');
    var fixe = function () { h.classList.remove('fi-js'); h.classList.add('fi-fixe'); };
    charge(function () { (w.requestIdleCallback || function (f) { setTimeout(f, 300); })(function () {
      if (S.getBoundingClientRect().top < innerHeight - 40) return fixe(); /* déjà à l'écran : l'image finale, rien ne change sous les yeux */
      salle();
    }); });
  }
  function doux(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function salle() {
    var N = +S.dataset.images, T = 2.7, scene = S.firstElementChild, tel = innerWidth <= innerHeight, qui = ICI + 'salle/' + (tel ? 'tel-' : 'ordi-'), I = [], F, fleurs, lueur, t = 0, av = 0, pret = 0, vu = 0, joue = 0, passe = 0,
      toile = d.createElement('canvas'), x = toile.getContext('2d', { alpha: false });
    toile.setAttribute('aria-hidden', 'true'); toile.width = tel ? 780 : 1440; toile.height = tel ? 1671 : 900;

    function fond(c) { var k = Math.min(N - 1, Math.floor(c)), r = c - k; x.drawImage(I[k], 0, 0, toile.width, toile.height); if (r > .004 && k < N - 1) { x.globalAlpha = r; x.drawImage(I[k + 1], 0, 0, toile.width, toile.height); x.globalAlpha = 1; } }
    /* une fleur : [pied x y, tête x y, moment, puis la tige et chaque étape d'ouverture : place dans la planche, taille, place dans l'image] */
    function fleur(f, g, V) {
      var t = (g - f[4]) / .42; if (t <= 0) return; t = Math.min(1, t);
      var m = doux(t / .7), kx = .5 + .5 * m, o = doux((t - .28) / .72), e = (.42 + .58 * doux((t - .1) / .9)) * Math.min(1, t / .1), X = f[0] + (f[2] - f[0]) * kx, Y = f[1] + (f[3] - f[1]) * m, n = (f.length - 11) / 6, j = o * (n - 1), k = Math.floor(j), r;
      x.setTransform(1, 0, V, 1, -V * f[1], 0);
      x.drawImage(fleurs, f[5], f[6], f[7], f[8], f[0] + (f[9] - f[0]) * kx, f[1] + (f[10] - f[1]) * m, f[7] * kx, f[8] * m);
      r = f[f.length - 4] * 1.15 * e * (.3 + .7 * o); x.globalCompositeOperation = 'lighter'; x.drawImage(lueur, X - r, Y - r, r * 2, r * 2); x.globalCompositeOperation = 'source-over';
      /* une seule étape à la fois, pleine : sa taille glisse vers celle de la suivante, jamais de fondu */
      var a = 11 + k * 6, s = k + 1 < n ? a + 6 : a, q = j - k < .5 ? a : s, z = e * (f[a + 2] + (f[s + 2] - f[a + 2]) * (j - k)) / f[q + 2];
      x.drawImage(fleurs, f[q], f[q + 1], f[q + 2], f[q + 3], X + (f[q + 4] - f[2]) * z, Y + (f[q + 5] - f[3]) * z, f[q + 2] * z, f[q + 3] * z);
      x.setTransform(1, 0, 0, 1, 0, 0);
    }
    /* l'herbe avance pendant une seconde et quart, les fleurs la suivent de près ; chacune se redresse et se pose */
    function dessiner() {
      fond(doux(t / 1.25) * (N - 1)); var g = (t - .4) / (T - .4) * 1.12;
      F.forEach(function (f, i) { fleur(f, g, .045 * Math.sin(5.4 * t + i * .9) * Math.max(0, 1 - t / T)); });
    }
    function image(n) { t = Math.min(T, t + Math.min(.05, (n - av) / 1000 || .016)); av = n; dessiner(); if (t < T) requestAnimationFrame(image); else fin3(); }
    function fin3() { oeil3.disconnect(); I.concat(fleurs).forEach(function (b) { b.close(); }); I = []; h.classList.add('fi-finie'); }
    function essai() {
      if (!pret || joue) return; if (passe) { joue = 1; t = T; dessiner(); return fin3(); } /* déjà dépassée : elle est fleurie quand on remonte */
      if (vu) { if (ouvert()) return setTimeout(essai, 500); joue = 1; av = performance.now(); requestAnimationFrame(image); }
    }
    var oeil3 = new IntersectionObserver(function (L) { L.forEach(function (e) {
      vu = e.intersectionRatio >= .33; if (!e.isIntersecting) { passe = e.boundingClientRect.bottom <= 0; if (joue) t = T; } essai();
    }); }, { threshold: [0, .34] });

    function prendre(nom) { return prendreFichier(qui + nom + '.avif').then(function (r) { return r.blob(); }).then(createImageBitmap); }
    prendre('a0').then(function (b) {
      I[0] = b; fond(0); scene.insertBefore(toile, scene.children[1]); oeil3.observe(S);
      lueur = d.createElement('canvas'); lueur.width = lueur.height = 128; var y = lueur.getContext('2d'), G = y.createRadialGradient(64, 64, 0, 64, 64, 64); [0, .25, .5, .75, 1].forEach(function (r) { G.addColorStop(r, 'rgba(255,199,122,' + (.3 * (1 - r) * (1 - r)).toFixed(3) + ')'); }); y.fillStyle = G; y.fillRect(0, 0, 128, 128);
      defile(function () { /* au premier défilement seulement, tout d'un coup ; s'il manque une pièce, la salle reste allumée et ne joue pas */
        var L = [prendreFichier(qui + 'fleurs.json').then(function (r) { return r.json(); }).then(function (q) { F = q; }), prendre('fleurs').then(function (b) { fleurs = b; })];
        for (var n = 1; n < N; n++) (function (n) { L.push(prendre('a' + n).then(function (b) { I[n] = b; })); })(n);
        Promise.all(L).then(function () { pret = 1; essai(); }, function () {});
      });
    }, fixe);
  }
})();
