/* Le programme FLORE, comme une appli de festival. Aucune bibliothèque.
   La page est complète sans ce script (artistes, lieux, textes, liens). Il ajoute : les cinq onglets, les lieux et les fiches qui s'ouvrent
   depuis ce qu'on touche, le bouton retour, « Mon programme », le plan, l'envoi à une amie, l'usage sans réseau, le jour J. */
(function () {
  'use strict';
  var D = document, W = window, B = D.body, H = history;
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), DEPART = location.search;
  var CALME = W.matchMedia('(prefers-reduced-motion: reduce)'), GRAND = W.matchMedia('(min-width:900px)');
  var VERSION = (/[?&]v=([\w]+)/.exec((D.currentScript || {}).src || '') || [0, '1'])[1];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var borne = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var SITE = 'https://flore-festival.fr', IMG = '/programme/img/';
  var svg = function (n) { return $('#s-' + n).innerHTML; };

  /* Les lieux que l'on peut garder (textes déjà publics). « m » : le moment proposé, comme dans la journée d'exemple de l'accueil. « h » : le hall. */
  var LIEUX = {
    causeries: { nom: 'Les Causeries de\u00a0Flore', l: 'Auditorium', volet: 'causeries', m: 'aprem', vue: IMG + 'causeries-s.webp' },
    jardin: { nom: 'Le Jardin des\u00a0Saveurs', l: 'Sans gluten et sans lactose', volet: 'jardin', m: 'midi', vue: IMG + 'nappe-s.webp' },
    bars: { nom: 'Les bars', l: 'Un dans chaque hall', volet: 'bars', m: 'soir', h: 'A, B' },
    boutique: { nom: 'La Boutique', l: 'Sans gluten, à emporter', volet: 'boutique', m: 'matin', h: 'B' },
    'bien-etre': { nom: 'Le Cocon\u00a0Flore', l: 'Une pause au calme', volet: 'pause', m: 'aprem', h: 'B' },
    enfants: { nom: 'L’espace enfants', l: 'Pour les plus petits', volet: 'famille', m: 'aprem', h: 'B' }
  };
  var ONGLETS = ['tout', 'concerts', 'causeries', 'manger', 'journee'];
  var MOMENTS = [['matin', 'En arrivant, dès 11h'], ['midi', 'À midi'], ['aprem', 'L’après-midi'], ['soir', 'Le soir, jusqu’à 22h']];
  var MOTS = { matin: 'en arrivant', midi: 'à midi', aprem: 'l’après-midi', soir: 'le soir' };

  /* ---------- les données : celles de la page d'abord, puis la dernière version du site ---------- */
  var RE_HEURE = /^\d{1,2}h\d{0,2}$/, LEGERES = {}, ARTISTES = [], COMPLETS = null, TALKS = [], EXPOS = [];
  try { ARTISTES = JSON.parse($('#pg-donnees').textContent); } catch (e) {}
  ARTISTES.forEach(function (a) { LEGERES[a.slug] = a.photo; });
  function photo(a, petit) { return LEGERES[a.slug] === a.photo ? IMG + a.slug + (petit ? '-s' : '') + '.webp' : a.photo; }
  function heure(h) { return RE_HEURE.test(h || '') ? h : ''; }
  /* « Lily » a son écriture à elle */
  function nomH(a) { return a.slug === 'lily' ? '<span class="lily">' + esc(a.nom) + '</span>' : esc(a.nom); }
  function leger(a) {
    var g = (a.genres || []).slice(0, 2).map(function (x, i) { return i && /^[A-ZÀ-Ý][a-zà-ÿ]/.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x; }).join(', ');
    var u = ((a.a_la_une && a.a_la_une.fr) || '').replace(/«\s*/g, '«\u00a0').replace(/\s*»/g, '\u00a0»');
    return { slug: a.slug, nom: a.nom.replace(/^(\S+ .*) (\S+)$/, '$1\u00a0$2'), heure: heure(a.heure), scene: a.scene || '', genres: g, une: u, photo: a.photo_url || '', credit: a.photo_credit || '', mot: String(a.coup_de_coeur || '').trim() };
  }
  function lire(url) {
    return fetch(url + '?v=' + Date.now()).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      try { localStorage.setItem('flore-cache:' + url, JSON.stringify(d)); } catch (e) {}
      return d;
    }).catch(function () { try { return JSON.parse(localStorage.getItem('flore-cache:' + url)) || []; } catch (e) { return []; } });
  }
  function trouve(l, s) { return l.filter(function (a) { return a.slug === s; })[0]; }
  function chose(cle) {
    var i = cle.indexOf(':'), t = cle.slice(0, i), s = cle.slice(i + 1), a;
    if (t === 'artiste' && (a = trouve(ARTISTES, s))) return { cle: cle, t: t, slug: s, nom: a.nom, nomH: nomH(a), sous: a.heure ? a.heure + ', ' + a.scene : 'Horaire à venir', heure: a.heure, img: photo(a, 1), fond: 'v-artiste', href: '/artistes/' + s + '/' };
    if (t === 'lieu' && (a = LIEUX[s])) return { cle: cle, t: t, slug: s, nom: a.nom, nomH: esc(a.nom), sous: a.l, volet: a.volet, vue: a.vue, h: a.h, fond: 'tu-' + a.volet, href: '/programme/?vue=' + a.volet, m: a.m };
    if (t === 'causerie' && (a = trouve(TALKS, s))) return { cle: cle, t: t, slug: s, nom: a.titre, nomH: esc(a.titre), sous: (heure(a.heure) ? a.heure : 'Horaire à venir') + ', auditorium', heure: heure(a.heure), href: '/causeries/' + s + '/' };
    if (t === 'exposant' && (a = trouve(EXPOS, s))) return { cle: cle, t: t, slug: s, nom: a.nom, nomH: esc(a.nom), sous: a.zone || '', href: '/nos-exposants/' + s + '/', m: 'aprem' };
    return null;
  }
  var minutes = function (h) { var m = /^(\d{1,2})h(\d{0,2})$/.exec(h || ''); return m ? +m[1] * 60 + (+(m[2] || 0)) : 9999; };
  function anime(el, images, o) { if (CALME.matches || !el || !el.animate) return { finished: Promise.resolve() }; return el.animate(images, o); }
  function apres(a, f) { a.finished.then(f, f); }

  /* =====================================================================
     La pile des écrans. En bas, « Tout ». Par-dessus, l'onglet ouvert (« onglet:concerts »), puis ce qu'on a touché : « artiste:estl »,
     « lieu:jardin », « feuille:plan ». L'historique du navigateur garde la même pile : le bouton retour du téléphone enlève l'écran du
     dessus, l'adresse reste partageable. Les onglets, le plan et « Réserver ma place » sont toujours là.
     ===================================================================== */
  var pile = [], retours = {}, geste = null, muet = false;
  var fiche = $('#fiche'), fc = $('.fiche-c', fiche), accueil = $('#pg-accueil'), table = $('.pg-table'), ici = $('#pg-ici');
  var E = 'cubic-bezier(.3,.75,.15,1)', FERME = 'cubic-bezier(.4,.05,.2,1)';
  var sorte = function (id) { return id ? id.slice(0, id.indexOf(':')) : ''; }, quoi = function (id) { return id ? id.slice(id.indexOf(':') + 1) : ''; };
  var dessus = function () { return pile[pile.length - 1] || ''; };
  var feuille = function () { return sorte(dessus()) === 'feuille' ? quoi(dessus()) : null; };
  function ecran(id) { return !id ? null : sorte(id) === 'onglet' ? $(quoi(id) === 'journee' ? '#f-journee' : '#o-' + quoi(id)) : sorte(id) === 'lieu' ? $('#lieu-' + quoi(id)) : sorte(id) === 'artiste' ? fiche : $('#f-' + quoi(id)); }
  function existe(id) { return sorte(id) === 'artiste' ? !!trouve(ARTISTES, quoi(id)) : !!ecran(id); }
  function montre(el, oui) { if (/\b(lieu|onglet)\b/.test(el.className)) el.classList.toggle('la', oui); else el.hidden = !oui; }
  function url(o) {
    var p = new URLSearchParams(location.pathname.indexOf('/programme') === 0 ? location.search : DEPART);
    ['vue', 'plan', 'artiste', 'journee'].forEach(function (k) { p.delete(k); });
    if (o.vue) p.set('vue', o.vue); if (o.plan != null) p.set('plan', o.plan); if (o.artiste) p.set('artiste', o.artiste);
    var s = p.toString().replace(/=(?=&|$)/g, ''); return '/programme/' + (s ? '?' + s : '');
  }
  function adresse(id, zone) {
    var t = sorte(id), q = quoi(id);
    return t === 'onglet' ? url({ vue: q === 'journee' ? 'mon-programme' : q }) : t === 'lieu' ? url({ vue: q }) : t === 'artiste' ? (navigator.onLine === false ? url({ artiste: q }) : '/artistes/' + q + '/') : q === 'plan' ? url({ plan: zone || '' }) : url({});
  }
  function noter(remplace, zone) { try { H[remplace ? 'replaceState' : 'pushState']({ pile: pile.slice() }, '', adresse(dessus(), zone)); } catch (e) { muet = true; } }
  function depuisAdresse() {
    var p = new URLSearchParams(location.search), a = /^\/artistes\/([a-z0-9-]+)\/$/.exec(location.pathname), s = a ? a[1] : p.get('artiste'), v = p.get('vue');
    var id = s ? 'artiste:' + s : p.has('plan') ? 'feuille:plan' : v ? vue(v) : ''; return id && existe(id) ? [id] : [];
  }
  function vue(v) { v = { 'mon-programme': 'journee', exposants: 'manger', cocon: 'pause' }[v] || v; return (ONGLETS.indexOf(v) > 0 ? 'onglet:' : 'lieu:') + v; }
  /* revenir de n écrans : toujours par l'historique, pour que le bouton retour et la croix fassent la même chose */
  function reculer(o, n) {
    n = n || 1; if (!pile.length) return; geste = o || null;
    if (muet) { var g = geste; geste = null; poserPile(pile.slice(0, -n), g || {}); } else H.go(-n);
  }
  W.addEventListener('popstate', function (e) { var o = geste || {}; geste = null; poserPile(e.state && e.state.pile ? e.state.pile.filter(existe) : depuisAdresse(), o); if (o.puis) o.puis(); });
  function poserPile(cible, o) {
    var k = 0; while (k < pile.length && k < cible.length && pile[k] === cible[k]) k++;
    var sortent = pile.slice(k), entrent = cible.slice(k), i;
    if (!sortent.length && !entrent.length) return;
    if (!entrent.length) { /* on referme : les étages du milieu s'effacent d'un coup, celui du dessus retourne à sa tuile */
      var id = sortent[sortent.length - 1]; pile = cible.slice(); for (i = 0; i < sortent.length - 1; i++) fermer(sortent[i], { sec: true });
      remettre(); fermer(id, o); figer(); viser(id); return;
    }
    if (sortent.length === 1 && entrent.length === 1 && sorte(sortent[0]) === 'artiste' && sorte(entrent[0]) === 'artiste') { pile = cible.slice(); dessinerFiche(quoi(entrent[0])); figer(); return; }
    pile = pile.slice(0, k); sortent.reverse().forEach(function (x) { fermer(x, { sec: true }); });
    entrent.forEach(function (x, n) { entrer(x, { sec: n < entrent.length - 1 }); });
  }
  /* après une fermeture : chaque écran resté dans la pile est bien là, à sa place, avec le bon contenu */
  function remettre() { pile.forEach(function (id, n) { var el = ecran(id); montre(el, true); el.classList.remove('dessous'); el.style.zIndex = 1050 + n; if (sorte(id) === 'artiste' && fiche.getAttribute('data-slug') !== quoi(id)) remplirFiche(quoi(id)); if (id === 'onglet:journee') dessinerJournee(); }); table.classList.remove('dessous'); }
  function figer() {
    var h = dessus(), n = pile.length, o = onglet();
    table.inert = n > 0; $$('.ecran').forEach(function (e) { e.inert = !(n && e === ecran(h)); });
    $$('.pg-barre .ong').forEach(function (b) { if (b.getAttribute('data-ong') === o) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    $$('.h-plan').forEach(function (b) { if (h === 'feuille:plan') b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    B.setAttribute('data-onglet', o); B.setAttribute('data-volet', sorte(h) === 'lieu' ? quoi(h) : sorte(h) === 'artiste' ? 'concerts' : o); plaque();
  }
  function onglet() { return sorte(pile[0]) === 'onglet' ? quoi(pile[0]) : 'tout'; }
  /* la plaque de l'onglet ouvert glisse jusqu'à sa place */
  function plaque() { var b = $('.pg-barre [aria-current]'); if (!b || !ici) return; ici.style.width = b.offsetWidth + 'px'; ici.style.transform = 'translateX(' + b.offsetLeft + 'px)'; if (!ici.classList.contains('pret')) requestAnimationFrame(function () { ici.classList.add('pret'); }); }
  /* ce qui est entièrement couvert n'est plus dessiné : le téléphone respire */
  function couvrir() { var n = pile.length; if (!n) return; [table].concat(pile.slice(0, -1).map(ecran)).forEach(function (x) { if (x !== ecran(dessus())) x.classList.add('dessous'); }); }
  function decouvrir() { var d = pile[pile.length - 2]; if (d) ecran(d).classList.remove('dessous'); else table.classList.remove('dessous'); }
  /* le doigt (ou le clavier) revient sur ce qu'il avait touché */
  function viser(id) {
    var r = retours[id]; delete retours[id];
    if (!r || !D.contains(r) || r.closest('[inert],[hidden]') || (sorte(id) === 'artiste' && r.getAttribute('data-artiste') !== quoi(id))) r = touche(id);
    if (!r && dessus()) r = $('h2', ecran(dessus())); if (r && r.focus) r.focus({ preventScroll: true });
  }
  /* la tuile, la carte ou la ligne qui mène à cet écran, sur l'écran qui est maintenant dessus */
  function touche(id) {
    var z = dessus() ? ecran(dessus()) : accueil, q = quoi(id), l = sorte(id) === 'lieu' ? '.tu a[data-aller="' + q + '"],.m-r a[data-aller="' + q + '"],.coupon a[data-aller="' + q + '"]' : sorte(id) === 'artiste' ? '.carte a[data-artiste="' + q + '"],.coupon a[data-artiste="' + q + '"]' : '';
    return l ? $(l, z) : $$(sorte(id) === 'onglet' ? '.pg-barre [data-ong="' + onglet() + '"]' : '.h-plan').filter(function (b) { return b.offsetWidth; })[0];
  }

  function aller(id, o) { /* ouvrir un écran de plus */
    o = o || {}; if (!existe(id)) return false;
    var k = pile.indexOf(id); if (k > -1) { if (k < pile.length - 1) reculer({}, pile.length - 1 - k); return true; }
    entrer(id, o); noter(false, o.zone); return true;
  }
  function changer(id, o) { /* mettre un écran à la place de celui du dessus : le lieu d'à côté, l'autre onglet */
    var avant = dessus(); if (!avant) return aller(id, o); if (!existe(id) || avant === id) return;
    pile.pop(); var r = retours[avant]; entrer(id, o || {}); retours[id] = r; noter(true, (o || {}).zone);
    if (ecran(avant) !== ecran(id)) { var el = ecran(avant); el._j = (el._j || 0) + 1; el.style.zIndex = 1049; setTimeout(function () { if (pile.indexOf(avant) < 0) { montre(el, false); el.classList.remove('dessous'); } }, CALME.matches ? 0 : 330); }
  }
  function entrer(id, o) {
    var el = ecran(id), t = sorte(id), q = quoi(id), j = el._j = (el._j || 0) + 1;
    retours[id] = o.source || (D.activeElement !== B ? D.activeElement : null);
    arreter(el); if (t === 'artiste') remplirFiche(q); if (id === 'onglet:journee') dessinerJournee();
    pile.push(id); el.classList.remove('dessous'); montre(el, true); el.style.zIndex = 1050 + pile.length;
    var d = $('.ecran-d,.feuille-d', el), txt = $('.l-texte,.fiche-t', el), h = $('h2', el); if (d) d.scrollTop = 0; if (txt) txt.scrollTop = 0; el.classList.remove('pasee'); figer();
    if (id === 'feuille:plan') chargerPlan().then(function () { if (feuille() === 'plan') W.PGPlan.ouvrir(o.zone || null); }, function () { $('#pa-map-load').textContent = 'Le plan n’a pas pu se charger. Vérifie ta connexion.'; });
    var fin = function () { if (el._j !== j) return; if (dessus() === id) couvrir(); grandes(el); };
    if (o.sec || CALME.matches) fin();
    else if (o.cote || t === 'onglet') { apres(anime(el, [{ transform: 'translateX(' + (o.cote || 1) * 30 + '%)', opacity: 0 }, { opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 250, easing: E }), fin); }
    else if (t === 'feuille') apres(anime(el, [{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: E }), fin);
    else grandir(el, o.source, fin);
    if (h) { if (!h.hasAttribute('tabindex')) h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  function fermer(id, o) {
    var el = ecran(id), j = el._j = (el._j || 0) + 1, dy = o.dy || 0; arreter(el);
    var fin = function () { if (el._j !== j) return; arreter(el); el.style.transform = ''; el.style.pointerEvents = ''; if (pile.map(ecran).indexOf(el) < 0) { montre(el, false); if (el === fiche) { fc.innerHTML = ''; fiche.removeAttribute('data-slug'); } } };
    $$('iframe', el).forEach(function (f) { f.remove(); });
    if (o.sec || CALME.matches || pile.map(ecran).indexOf(el) > -1) { fin(); return; }
    el.style.pointerEvents = 'none'; el.style.zIndex = 1062; el.style.transform = '';
    if (sorte(id) === 'onglet') apres(anime(el, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(30%)', opacity: 0 }], { duration: 200, easing: FERME, fill: 'forwards' }), fin);
    else if (sorte(id) === 'feuille') apres(anime(el, [{ transform: 'translateY(' + dy + 'px)', opacity: 1 }, { transform: 'translateY(' + (dy + 40) + 'px)', opacity: 0 }], { duration: 190, easing: FERME, fill: 'forwards' }), fin);
    else rapetisser(el, touche(id), dy, fin);
  }
  function arreter(el) { if (el.getAnimations) el.getAnimations({ subtree: true }).forEach(function (a) { if (!(W.CSSTransition && a instanceof CSSTransition)) a.cancel(); }); }
  /* sous la photo légère, la grande : posée une fois arrivée, sans clignoter */
  function grandes(el) { $$('img[data-grand]', el).forEach(function (i) { var g = new Image(), s = i.getAttribute('data-grand'); i.removeAttribute('data-grand'); g.onload = function () { (g.decode ? g.decode() : Promise.resolve()).then(function () { i.src = s; }, function () { i.src = s; }); }; g.src = s; }); }

  /* ---------- la tuile grandit jusqu'à remplir l'écran, le texte arrive ensuite ----------
     On mesure où est posée la photo dans la tuile, où elle sera dans l'écran, et on fait glisser l'une vers l'autre : même photo, même cadrage. */
  function cadre(i, r) {
    var w = i.naturalWidth || +i.getAttribute('width') || 1, h = i.naturalHeight || +i.getAttribute('height') || 1, o = getComputedStyle(i).objectPosition.split(' ').map(function (x) { return parseFloat(x) / 100; }), s = Math.max(r.width / w, r.height / h);
    return { l: w * s, x: r.left + (r.width - w * s) * (isNaN(o[0]) ? .5 : o[0]), y: r.top + (r.height - h * s) * (isNaN(o[1]) ? .5 : o[1]) };
  }
  function vers(i, ri, src) { /* la transformation qui pose l'image « i » exactement comme « src » */
    var f = i.getBoundingClientRect(), a = cadre(src, ri), b = cadre(i, f), k = Math.max(a.l / b.l, ri.width / f.width, ri.height / f.height);
    var x = a.x - f.left - k * (b.x - f.left), y = a.y - f.top - k * (b.y - f.top);
    x = borne(x, ri.right - f.left - k * f.width, ri.left - f.left); y = borne(y, ri.bottom - f.top - k * f.height, ri.top - f.top);
    return 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
  }
  function decoupe(r, e) { return 'inset(' + [r.top - e.top, e.right - r.right, e.bottom - r.bottom, r.left - e.left].map(function (v) { return Math.max(0, v).toFixed(1) + 'px'; }).join(' ') + ')'; }
  function visible(r) { return r && r.width > 2 && r.bottom > 0 && r.top < W.innerHeight && r.right > 0 && r.left < W.innerWidth; }
  /* le nom de la tuile est le nom de l'écran : on le voit voyager de l'un à l'autre */
  function motVers(h, t) { if (!h || !t) return ''; var a = h.getBoundingClientRect(), b = t.getBoundingClientRect(); return a.width && b.width ? 'translate(' + (b.left - a.left).toFixed(1) + 'px,' + (b.top - a.top + (b.height - a.height * b.width / a.width) / 2).toFixed(1) + 'px) scale(' + (b.width / a.width).toFixed(4) + ')' : ''; }
  function pieces(el, source) {
    var tu = source && source.closest('.tu'), si = source && $('img', source), z = tu ? source : si;
    return { im: si && $('.l-photo img,.fiche-photo img', el), si: si, z: z, h: tu ? $$('h2 .m', el) : [], t: tu ? $$('.mot-g .m', source) : [] };
  }
  /* chaque mot part de sa place dans la liste et va prendre la sienne à l'écran */
  function voyage(p, o, retour) { p.h.map(function (h, i) { return motVers(h, p.t[i]); }).forEach(function (m, i) { if (!m) return; var k = [{ transform: m }, { transform: 'none' }]; anime(p.h[i], retour ? k.reverse() : k, o); }); }
  function grandir(el, source, fin) {
    var p = pieces(el, source), im = p.im, r = p.z && p.z.getBoundingClientRect(), e = el.getBoundingClientRect(), o = { duration: 320, easing: E };
    if (!visible(r)) { apres(anime(el, [{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: E }), fin); return; }
    var ph = im && im.parentNode; if (ph) { ph.style.overflow = 'visible'; anime(im, [{ transform: vers(im, p.si.getBoundingClientRect(), p.si) }, { transform: 'none' }], o); }
    voyage(p, o);
    $$('.l-texte,.fiche-t,.passe', el).forEach(function (t) { anime(t, [{ transform: 'translateY(34px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, delay: 120, fill: 'backwards', easing: E }); });
    anime($('.rond', el), [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 180, delay: 150, fill: 'backwards', easing: E });
    apres(anime(el, [{ clipPath: decoupe(r, e) }, { clipPath: 'inset(0px 0px 0px 0px)' }], o), function () { if (ph) ph.style.overflow = ''; fin(); });
  }
  function rapetisser(el, but, dy, fin) {
    var p = pieces(el, but), im = p.im, z = p.z, r;
    if (z) { /* ce qu'on avait touché a pu sortir de l'écran entre-temps : on le remet sous les yeux avant d'y retourner */
      var s = z.closest('.accueil,.ecran-d,.feuille-d'), rs = s && s.getBoundingClientRect(); r = z.getBoundingClientRect();
      if (s && (r.top < rs.top || r.bottom > rs.bottom) && r.height < rs.height) { s.scrollTop += r.top + r.height / 2 - rs.top - rs.height / 2; r = z.getBoundingClientRect(); }
    }
    var e = el.getBoundingClientRect(), d = $('.ecran-d', el), o = { duration: 270, easing: FERME, fill: 'forwards' };
    if (!visible(r)) { apres(anime(el, [{ transform: 'translateY(' + dy + 'px)', opacity: 1 }, { transform: 'translateY(' + (dy + 40) + 'px)', opacity: 0 }], { duration: 200, easing: FERME, fill: 'forwards' }), fin); return; }
    var pres = d.scrollTop < 140, ph = im && im.parentNode;
    $$('.l-texte,.fiche-t,.passe,.rond', el).forEach(function (t) { anime(t, [{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: 'forwards' }); });
    if (pres && im) { ph.style.overflow = 'visible'; anime(im, [{ transform: 'none' }, { transform: vers(im, p.si.getBoundingClientRect(), p.si) }], o); }
    if (pres) voyage(p, o, true);
    apres(anime(el, [{ transform: 'translateY(' + dy + 'px)', clipPath: 'inset(0px 0px 0px 0px)', opacity: 1 }, { opacity: 1, offset: pres ? .85 : .4 }, { transform: 'none', clipPath: decoupe(r, e), opacity: pres && !but.closest('.coupon') ? 1 : 0 }], o), function () { if (ph) ph.style.overflow = ''; fin(); });
  }
  /* le titre passe dans la barre du haut quand la photo est derrière nous */
  D.addEventListener('scroll', function (ev) { var t = ev.target; if (!t.classList || !t.classList.contains('ecran-d')) return; var el = t.closest('.ecran'), h = $('h2', el); el.classList.toggle('pasee', !GRAND.matches && !!h && h.getBoundingClientRect().top < el.getBoundingClientRect().top + 44); }, { capture: true, passive: true });

  /* ---------- les gestes : tirer vers le bas pour refermer, glisser de côté pour l'artiste d'à côté ---------- */
  function tirable(zone, el, haut) {
    var g = null;
    zone.addEventListener('touchstart', function (e) { if (e.touches.length > 1 || e.target.closest('select,input,.pa-vp')) { g = null; return; } g = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp, d: 0, la: 0 }; }, { passive: true });
    zone.addEventListener('touchmove', function (e) {
      if (!g || g.la < 0) return; var dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
      if (!g.la) { if (Math.abs(dx) + Math.abs(dy) < 6) return; if (dy > 0 && dy > Math.abs(dx) * 1.2 && haut() <= 0) { g.la = 1; decouvrir(); } else { g.la = -1; return; } }
      if (e.cancelable) e.preventDefault(); g.d = Math.max(0, dy - 6); el().style.transform = 'translateY(' + (g.d * .8).toFixed(1) + 'px)';
    }, { passive: false });
    function fin(e) {
      if (!g || g.la < 1) { g = null; return; } var v = g.d / Math.max(1, e.timeStamp - g.t), d = g.d; g = null;
      if (d > 110 || (v > .5 && d > 30)) reculer({ dy: d * .8 });
      else { var x = el(), de = x.style.transform; x.style.transform = ''; apres(anime(x, [{ transform: de }, { transform: 'none' }], { duration: 220, easing: E }), couvrir); }
    }
    zone.addEventListener('touchend', fin); zone.addEventListener('touchcancel', fin);
  }
  $$('.lieu').forEach(function (l) { var d = $('.ecran-d', l); tirable(d, function () { return l; }, function () { return GRAND.matches ? 1 : d.scrollTop; }); });
  tirable(fc, function () { return fiche; }, function () { var d = $('.ecran-d', fc); return GRAND.matches || !d ? 1 : d.scrollTop; });
  tirable($('#f-plan .feuille-h'), function () { return $('#f-plan'); }, function () { return 0; });
  (function () {
    var g = null;
    fc.addEventListener('touchstart', function (e) { var t = e.touches[0]; g = e.touches.length > 1 || t.clientX < 22 || t.clientX > W.innerWidth - 22 ? null : { x: t.clientX, y: t.clientY, la: 0, dx: 0 }; }, { passive: true });
    fc.addEventListener('touchmove', function (e) {
      if (!g || g.la < 0) return; var dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
      if (!g.la) { if (Math.abs(dx) + Math.abs(dy) < 10) return; if (Math.abs(dx) > Math.abs(dy) * 1.5) g.la = 1; else { g.la = -1; return; } }
      if (e.cancelable) e.preventDefault(); g.dx = dx; $('.ecran-d', fc).style.transform = 'translateX(' + (dx * .55).toFixed(1) + 'px)';
    }, { passive: false });
    var fin = function () { if (!g || g.la < 1) { g = null; return; } var dx = g.dx, d = $('.ecran-d', fc); g = null; if (Math.abs(dx) > 54) voisinArtiste(dx < 0 ? 1 : -1); else { var de = d.style.transform; d.style.transform = ''; anime(d, [{ transform: de }, { transform: 'none' }], { duration: 200, easing: E }); } };
    fc.addEventListener('touchend', fin); fc.addEventListener('touchcancel', fin);
  })();

  /* ---------- la fiche d'un artiste ---------- */
  var texte = function (s) { return esc(String(s == null ? '' : s).replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0')).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/\bLily\b/g, '<span class="lily">Lily</span>'); };
  function yt(u) { var m = (u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : null; }
  function autre(slug, sens) { var n = ARTISTES.length, k = ARTISTES.indexOf(trouve(ARTISTES, slug)); return ARTISTES[(k + sens + n) % n]; }
  function htmlFiche(a, c) {
    var h = '', liens = [], v = [], s = autre(a.slug, 1), p = autre(a.slug, -1);
    if (c) {
      [['spotify_url', 'Écouter sur Spotify'], ['deezer_url', 'Deezer'], ['apple_music_url', 'Apple Music'], ['instagram_url', 'Instagram'], ['tiktok_url', 'TikTok'], ['website_url', 'Son site'], ['linktree_url', 'Tous ses liens']].forEach(function (x) { if (c[x[0]]) liens.push([c[x[0]], x[1]]); });
      if (yt(c.youtube_url)) v.push([c.youtube_url, '']);
      (c.videos_extra || []).forEach(function (x) { if (yt(x.url)) v.push([x.url, x.label]); else liens.push([x.url, x.label]); });
    }
    h += '<div class="ecran-d"><figure class="fiche-photo"><img src="' + esc(photo(a)) + '" alt="' + esc(a.nom) + '" width="720" height="900"></figure><div class="fiche-t">';
    if (a.une) h += '<p class="etiq une">' + esc(a.une) + '</p>';
    h += '<h2 class="t-geant" id="fiche-t" tabindex="-1">' + nomH(a) + '</h2><p class="t-info faits">' + esc(a.genres) + '</p><p>' + esc(a.heure ? a.heure + ', ' + a.scene : a.scene + ', horaire à venir') + '</p>';
    h += '<div class="actions"><button type="button" class="garde-mot" data-garder="artiste:' + a.slug + '">' + svg('coeur') + '<span></span></button><button type="button" class="lien" data-partager="' + a.slug + '"><span>Partager</span></button></div>';
    var m = (c && c.coup_de_coeur) || a.mot; if (m) h += '<blockquote class="mot"><p class="t-info">' + texte(m) + '</p><cite>L’équipe FLORE</cite></blockquote>';
    if (v.length) { h += '<h3 class="t-info">En vidéo</h3>'; v.forEach(function (x) { var id = yt(x[0]); h += (x[1] ? '<p class="v-nom">' + esc(x[1]) + '</p>' : '') + '<button type="button" class="video" data-yt="' + id + '" aria-label="Lire la vidéo ' + esc((x[1] ? x[1] + ', ' : '') + a.nom) + '"><img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()"><span class="etiq">Lire la vidéo</span></button>'; }); h += '<p class="t-note">En la lançant, YouTube peut déposer ses cookies.</p>'; }
    if (c && c.bio) { var l = c.bio.join('').length > 700; h += '<h3 class="t-info">' + nomH(a) + ' à FLORE</h3><div class="bio' + (l ? ' court' : '') + '">' + c.bio.map(function (p) { return '<p>' + texte(p) + '</p>'; }).join('') + '</div>' + (l ? '<button type="button" class="lien" data-lire><span>Lire la suite</span></button>' : ''); }
    if (liens.length) h += '<h3 class="t-info">À écouter, à suivre</h3><div class="liens">' + liens.map(function (x) { return '<a class="lien" href="' + esc(x[0]) + '" target="_blank" rel="noopener"><span>' + esc(x[1]) + '</span></a>'; }).join('') + '</div>';
    if (a.credit) h += '<p class="t-note credit">Photo © ' + esc(a.credit) + '</p>';
    h += '</div></div>';
    if (s && s !== a) h += '<nav class="passe" aria-label="Les autres artistes"><a class="avant" href="/artistes/' + p.slug + '/" data-artiste="' + p.slug + '" data-cote="-1" aria-label="' + esc(p.nom) + '">' + svg('retour') + '</a><a class="apres" href="/artistes/' + s.slug + '/" data-artiste="' + s.slug + '" data-cote="1"><img src="' + esc(photo(s, 1)) + '" alt="" width="58" height="66"><span class="q"><small>Aussi à l’affiche</small><span>' + nomH(s) + '</span></span>' + svg('avance') + '</a></nav>';
    return h;
  }
  function complet(slug) { return COMPLETS && trouve(COMPLETS, slug); }
  function remplirFiche(slug) {
    var a = trouve(ARTISTES, slug); if (!a) return; fc.innerHTML = htmlFiche(a, complet(slug)); fiche.setAttribute('data-slug', slug); fiche.classList.remove('pasee'); $('.ecran-n', fiche).innerHTML = nomH(a); coeurs();
    if (!complet(slug)) pret.then(function () { if (fiche.getAttribute('data-slug') === slug && complet(slug)) { var y = $('.ecran-d', fc).scrollTop; fc.innerHTML = htmlFiche(a, complet(slug)); coeurs(); $('.ecran-d', fc).scrollTop = y; } });
  }
  /* d'un artiste à l'autre, sans revenir en arrière : l'écran reste, le contenu glisse */
  function dessinerFiche(slug, cote) {
    var clavier = D.activeElement && D.activeElement.closest && D.activeElement.closest('.passe') && (D.activeElement.classList.contains('avant') ? '.avant' : '.apres'); remplirFiche(slug);
    var d = $('.ecran-d', fc), c = cote || 1, i = $('.fiche-photo', fc), t = $('.fiche-t', fc);
    anime(i, [{ transform: 'translateX(' + c * 26 + '%)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: E }); anime(t, [{ transform: 'translateX(' + c * 14 + '%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: E }); d.scrollTop = 0;
    var f = clavier && $('.passe ' + clavier, fc) || $('#fiche-t'); f.focus({ preventScroll: true });
    retours['artiste:' + slug] = null;
  }
  function voisinArtiste(sens) { passer(autre(fiche.getAttribute('data-slug'), sens).slug, sens); }
  function passer(slug, sens) { if (sorte(dessus()) !== 'artiste') return; delete retours[dessus()]; pile[pile.length - 1] = 'artiste:' + slug; dessinerFiche(slug, sens); noter(true); figer(); }

  /* =====================================================================
     Mon programme : gardé sur le téléphone, sans compte (même mémoire que l'ancienne page, rien n'est perdu)
     ===================================================================== */
  var CLE = 'flore-mon-programme', CLE_M = 'flore-ma-journee', ongJ = $('#ong-journee'), nb = $('#pg-nb'), recue = null;
  function lis(k, v) { try { return JSON.parse(localStorage.getItem(k)) || v; } catch (e) { return v; } }
  function note(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var gardes = function () { return lis(CLE, []); }, moments = function () { return lis(CLE_M, {}); }, choses = function () { return gardes().map(chose).filter(Boolean); };
  function compter() { var n = choses().length; nb.hidden = !n; nb.textContent = n; ongJ.setAttribute('aria-label', 'Mon programme' + (n ? ', ' + n + ' choix' : '')); }
  function coeurs() {
    var g = gardes();
    if (W.PGPlan) W.PGPlan.aimer();
    $$('[data-garder]').forEach(function (b) {
      var c = b.getAttribute('data-garder'), on = g.indexOf(c) > -1, q = chose(c), s = $('span', b); b.setAttribute('aria-pressed', on);
      if (s) s.textContent = on ? 'Dans mon programme' : 'Ajouter à mon programme'; else if (q) b.setAttribute('aria-label', 'Ajouter ' + q.nom + ' à mon programme');
    });
  }
  function basculer(cle, b, tais) {
    var g = gardes(), i = g.indexOf(cle), q = chose(cle); if (!q) return; if (i < 0) g.push(cle); else g.splice(i, 1);
    note(CLE, g); coeurs();
    if (i < 0) { eclairer(b); voler(q, b); mot(q.nom + ', dans ton programme'); } else { compter(); if (!tais) mot('Retiré de ton programme'); }
  }
  /* une poursuite s'allume sur l'artiste choisi, comme sur scène : cinq images tenues, puis plus rien */
  function eclairer(b) {
    var ca = b.closest('.carte,.fiche'), p = ca && (ca === fiche ? $('.fiche-photo', ca) : ca); if (!p || CALME.matches || !p.animate) return;
    var f = D.createElement('i'); f.className = 'faisceau'; p.appendChild(f); apres(f.animate([{ opacity: 0 }, { opacity: .9 }, { opacity: .3 }, { opacity: 1 }, { opacity: 1 }, { opacity: .5 }, { opacity: 0 }].map(function (k) { k.easing = 'steps(1,end)'; return k; }), { duration: 560 }), function () { f.remove(); });
  }
  /* ce qu'on garde file se ranger dans « Mon programme » */
  function voler(q, b) {
    var saute = function () { compter(); anime($('svg', ongJ), [{ transform: 'none' }, { transform: 'translateY(3px)' }, { transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); };
    if (CALME.matches || !b.animate) { saute(); return; }
    var r2 = ongJ.getBoundingClientRect(), r = b.getBoundingClientRect(), c = D.createElement(q.img ? 'img' : 'span'), w = 66, ims = [], k; c.className = 'volant'; if (q.img) { c.alt = ''; c.src = q.img; } else { c.className += ' coeur-v'; c.innerHTML = svg('coeur'); } B.appendChild(c);
    var x0 = borne(r.left + r.width / 2 - w / 2, 8, W.innerWidth - w - 8), y0 = borne(r.top - 20, 70, W.innerHeight - 190), x1 = r2.left + r2.width / 2 - w / 2, y1 = r2.top - 20;
    for (k = 0; k <= 10; k++) { var t = k / 10; ims.push({ transform: 'translate(' + (x0 + (x1 - x0) * t).toFixed(1) + 'px,' + (y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 60 * (1 - t * .4)).toFixed(1) + 'px) scale(' + (1.1 - .8 * t * t).toFixed(3) + ')', opacity: k === 10 ? .2 : 1 }); }
    apres(c.animate(ims, { duration: 350, easing: 'cubic-bezier(.45,.05,.6,1)', fill: 'forwards' }), function () { c.remove(); saute(); });
  }
  var motT, motE = $('#pg-mot');
  function mot(t) { motE.innerHTML = esc(t).replace(/\bLily\b/g, '<span class="lily">Lily</span>'); motE.classList.add('la'); clearTimeout(motT); motT = setTimeout(function () { motE.classList.remove('la'); }, 1400); }

  function vig(q) { return q.img || q.vue ? '<span class="vig ' + q.fond + '"><img src="' + esc(q.img || q.vue) + '" alt=""></span>' : q.h ? '<span class="vig ' + q.fond + '"><span class="h">' + (q.h.length > 1 ? 'Halls' : 'Hall') + '<b' + (q.h.length > 1 ? ' class="deux"' : '') + '>' + q.h + '</b></span></span>' : ''; }
  function coupon(q) {
    var m = moments()[q.cle] || q.m, attr = q.t === 'artiste' ? ' data-artiste="' + q.slug + '"' : q.volet ? ' data-aller="' + q.volet + '"' : '';
    return '<li class="coupon" data-cle="' + esc(q.cle) + '"><a class="c-t" href="' + esc(q.href) + '"' + attr + '>' + vig(q) + '<span><span class="n">' + q.nomH + '</span><small>' + esc(q.sous) + '</small></span></a>' +
      (q.m ? '<label>Quand ?<select aria-label="Quand, pour ' + esc(q.nom) + '" data-quand="' + esc(q.cle) + '">' + MOMENTS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === m ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' : '') +
      '<button type="button" class="oter" data-oter="' + esc(q.cle) + '" aria-label="Retirer ' + esc(q.nom) + '">' + svg('croix') + '</button></li>';
  }
  /* le nom d'un lieu dans une case : le même grand mot que sur son écran */
  function grandNom(q) { var t = q.t === 'lieu' && $('#lt-' + q.volet); return t ? '<span class="case-n grand mot-g" style="' + t.getAttribute('style') + '">' + t.innerHTML + '</span>' : '<span class="case-n">' + q.nomH + '</span>'; }
  function cases(l) { return '<ul class="cases' + (l.length === 5 ? ' v5' : '') + '">' + l.map(function (cle) { var q = chose(cle); return '<li><button type="button" class="case ' + q.fond + '" data-poser="' + cle + '" aria-label="Ajouter ' + esc(q.nom) + ' à mon programme">' + (q.h ? '' : vig(q)) + grandNom(q) + '<span class="garder rond-c">' + svg('coeur') + '</span></button></li>'; }).join('') + '</ul>'; }
  function dessinerJournee() {
    var g = choses(), h = '', mm = moments(), pas = function (c) { return !g.some(function (q) { return q.cle === c; }); };
    var scene = g.filter(function (q) { return !q.m; }), avec = scene.filter(function (q) { return q.heure; }).sort(function (a, b) { return minutes(a.heure) - minutes(b.heure); }), sans = scene.filter(function (q) { return !q.heure; });
    var A = ARTISTES.map(function (x) { return 'artiste:' + x.slug; }).filter(pas), LI = Object.keys(LIEUX).map(function (k) { return 'lieu:' + k; }).filter(pas);
    if (recue) h += '<div class="recu"><p class="t-info">On t’envoie un programme pour FLORE.</p><p>' + esc(phrase(recue.map(function (x) { return chose(x.cle); }).filter(Boolean))) + '</p><p>À deux, c’est 29,99 € la place, hors frais de service.</p><button type="button" class="bt" data-recu>Garder ce programme</button></div>';
    if (!g.length) h += '<section class="moment m-scene"><h3 class="t-titre">Qui veux-tu voir ?</h3>' + cases(A) + '</section><section class="moment m-idees"><h3 class="t-titre">Et toute la journée</h3>' + cases(LI) + '</section>';
    else {
      if (scene.length) h += '<section class="moment m-scene"><h3 class="t-info">Sur scène</h3>' + (avec.length ? '<ul>' + avec.map(coupon).join('') + '</ul>' : '') + (sans.length ? '<ul>' + sans.map(coupon).join('') + '</ul>' : '') + (avec.some(function (q, i) { return i && avec[i - 1].heure === q.heure; }) ? '<p class="t-note choc">Deux moments de ton programme tombent à la même heure.</p>' : '') + (sans.length ? '<p class="t-note">Les horaires arrivent. Ils se rangeront ici tout seuls.</p>' : '') + '</section>';
      MOMENTS.forEach(function (m) { var ici = g.filter(function (q) { return q.m && (mm[q.cle] || q.m) === m[0]; }); if (ici.length) h += '<section class="moment m-' + m[0] + '"><h3 class="t-info">' + m[1] + '</h3><ul>' + ici.map(coupon).join('') + '</ul></section>'; });
      var reste = A.concat(LI).slice(0, 6); if (reste.length) h += '<section class="moment m-idees"><h3 class="t-info">À ajouter</h3>' + cases(reste) + '</section>';
    }
    $('#pg-journee').innerHTML = h; $('#f-journee').classList.toggle('vierge', !g.length); $('#pg-envoi').hidden = !g.length; $('#pg-apercu').hidden = true;
    $('#pg-sous').textContent = g.length ? 'Samedi 17 avril 2027, à ton rythme.' : 'Touche un cœur, il se range ici. Tout reste sur ton téléphone, sans compte.'; calendrier(g);
  }
  function phrase(g) {
    var et = function (l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0]; }, s = g.filter(function (q) { return q.t === 'artiste'; }).map(function (q) { return q.nom; }), l = g.filter(function (q) { return q.t !== 'artiste'; }).map(function (q) { return q.t === 'lieu' ? q.nom.charAt(0).toLowerCase() + q.nom.slice(1) : q.nom; });
    return (s.length ? 'Sur scène : ' + et(s) + '. ' : '') + (l.length ? 'Et aussi ' + et(l) + '.' : '');
  }
  /* le lien : seulement ce qui est gardé, jamais un nom ni une adresse */
  var LETTRE = { matin: 'm', midi: 'd', aprem: 'a', soir: 's' };
  function lien(g) { var mm = moments(); return SITE + '/programme/?journee=' + g.map(function (q) { return q.t.charAt(0) + '_' + q.slug + (q.m ? '_' + LETTRE[mm[q.cle] || q.m] : ''); }).join('.'); }
  function lireLien(s) {
    var T = { a: 'artiste', l: 'lieu', c: 'causerie', e: 'exposant' };
    return s.split('.').slice(0, 30).map(function (x) { var m = /^([alce])_([a-z0-9-]{1,60})(?:_([mdas]))?$/.exec(x); return m && { cle: T[m[1]] + ':' + m[2], m: Object.keys(LETTRE).filter(function (k) { return LETTRE[k] === m[3]; })[0] }; }).filter(Boolean);
  }
  function calendrier(g) {
    var u = function (s) { return s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'); }, z = function (x) { return ('0' + Math.floor(x / 60)).slice(-2) + ('0' + x % 60).slice(-2) + '00Z'; }, S = 'DTSTAMP:20261225T000000Z\r\n';
    var i = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//FLORE Festival//FR\r\nBEGIN:VEVENT\r\nUID:flore-festival-2027@flore-festival.fr\r\n' + S + 'DTSTART:20270417T090000Z\r\nDTEND:20270417T200000Z\r\nSUMMARY:FLORE Festival 2027\r\nDESCRIPTION:' + u((phrase(g) + '\nLe programme : ' + SITE + '/programme/').trim()) + '\r\nLOCATION:Ainterexpo\\, 25 avenue du Marechal Juin\\, 01000 Bourg-en-Bresse\r\nEND:VEVENT\r\n';
    g.forEach(function (q) { if (!q.heure) return; var m = minutes(q.heure) - 120; i += 'BEGIN:VEVENT\r\nUID:flore-2027-' + q.slug + '@flore-festival.fr\r\n' + S + 'DTSTART:20270417T' + z(m) + '\r\nSUMMARY:' + u(q.nom + ', FLORE Festival') + '\r\nEND:VEVENT\r\n'; });
    $('#pg-cal').href = 'data:text/calendar;charset=utf8,' + encodeURIComponent(i + 'END:VCALENDAR\r\n');
  }

  /* l'image à envoyer, au format story : dessinée ici, sur le téléphone. Rien ne part ailleurs. */
  function charger(s) { return new Promise(function (ok) { var i = new Image(); if (/^https?:/.test(s)) i.crossOrigin = 'anonymous'; i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = s; }); }
  function regle(n, v) { return (getComputedStyle(B).getPropertyValue(n) || '').trim() || v; }   /* polices et graisses du site, réglées dans fait-main.css */
  /* « Lily » garde son écriture dans l'image aussi : ses quatre lettres, prises dans notre typo (1 000 unités par corps) */
  var LILY = { w: 1.506, d: 'M58 -2 46 -7 37 -15 27 -46 25 -61 29 -82 28 -95 32 -116V-131L37 -167L40 -224L43 -238V-253L48 -291V-327L56 -392L55 -431L61 -472V-491L67 -521V-538L73 -567L72 -591L74 -598L76 -644L79 -657V-669L84 -684L92 -700L97 -707L109 -717L141 -721L226 -722L237 -720L254 -713L267 -700L271 -681L275 -671V-661L271 -645V-628L267 -607V-572L263 -542V-510L260 -490V-466L255 -441L254 -420L251 -406V-390L245 -343L242 -291L238 -265V-244L236 -237L237 -217L234 -201L235 -172L239 -162L245 -155L256 -149L271 -145H327L342 -148L379 -149L402 -145L409 -142L419 -132L425 -123L429 -112V-105L433 -90V-64L429 -37L423 -24L403 -8L396 -5L355 2L309 3L294 1L238 2L231 4L164 6L121 3L93 4ZM537 -577 528 -590 524 -599 520 -638 521 -652 529 -682 538 -695 544 -700 566 -709 582 -712 618 -711 672 -713 685 -709 701 -698 710 -682 713 -672 715 -622 710 -596 703 -581 692 -568 674 -560 655 -558 634 -559 623 -557H608L566 -563L542 -572ZM517 6 504 1 491 -10 487 -19 482 -42 484 -86 489 -108 491 -134V-187L496 -224L498 -294L502 -317L501 -340L503 -348L505 -387L510 -412V-441L514 -476L522 -493L531 -502L560 -517L605 -521L617 -526H624L639 -522H666L686 -510L694 -500L699 -487L702 -444L696 -398L697 -380L694 -367L693 -325L689 -293L687 -244L684 -228L685 -193L684 -181L679 -163L681 -135L678 -103V-82L672 -37L668 -25L658 -5L647 4L636 8L609 12H585L578 10L549 11L538 8ZM768 8 749 -2 737 -17 733 -31 732 -66 734 -71 733 -103 736 -123 738 -127 739 -155 742 -175 741 -199 747 -219V-247L750 -270L749 -283L752 -320V-342L754 -352L753 -369L755 -378V-403L759 -427L761 -467L766 -496L765 -515L767 -522V-575L771 -596V-628L776 -649L775 -675L777 -688L783 -709L794 -731L803 -741L815 -747L830 -751H881L902 -754L940 -751L955 -744L963 -736L967 -729L969 -719V-685L963 -642L961 -566L958 -549V-530L954 -506L955 -493L950 -461L948 -379L944 -363L943 -280L940 -270L937 -246L938 -229L934 -183V-151L929 -134L930 -114L926 -97V-65L922 -28L917 -15L908 -3L900 5L889 9L867 13H822ZM1029 193 1019 184 1014 175 1011 155 1012 120 1014 109 1020 93 1026 83 1032 77 1044 71 1065 68 1088 61 1100 60 1112 55 1122 45 1134 24 1135 6 1133 -22 1124 -47 1123 -62 1117 -79 1110 -119 1102 -136 1100 -160 1081 -231 1080 -242 1067 -282 1065 -297 1059 -312 1055 -334 1050 -352 1043 -368 1038 -395 1028 -426 1027 -440 1022 -457V-486L1025 -493L1030 -499L1046 -510L1086 -517L1162 -519L1191 -510L1205 -493L1214 -474L1226 -426L1233 -377L1240 -354L1244 -348L1248 -346H1254L1260 -349L1265 -354L1272 -366L1276 -382L1284 -396L1288 -407L1290 -425L1304 -464L1307 -478L1312 -490L1323 -502L1339 -513L1355 -517H1449L1470 -510L1484 -499L1490 -489V-465L1486 -447L1474 -421L1468 -396L1463 -387L1454 -360L1445 -341L1437 -306L1424 -280L1416 -251L1406 -230L1404 -222L1397 -210L1381 -163L1375 -151L1372 -138L1366 -123L1360 -95L1349 -75L1341 -49L1333 -31L1329 -12L1321 3L1308 47L1302 57L1294 79L1293 86L1289 94L1271 119L1261 129L1199 181L1182 191L1143 200L1055 201Z' };
  function large(x, t, T) { return t.split('Lily').reduce(function (s, p, i) { return s + (i ? LILY.w * T : 0) + (p ? x.measureText(p).width : 0); }, 0); }
  function ecrire(x, t, a, b, T) { x.fillStyle = '#fff'; t.split('Lily').forEach(function (p, i) { if (i) { x.save(); x.translate(a, b); x.scale(T / 1000, T / 1000); x.fill(new Path2D(LILY.d)); x.restore(); a += LILY.w * T; } if (p) { x.fillText(p, a, b); a += x.measureText(p).width; } }); }
  function affiche(g) {
    var mm = moments(), scene = g.filter(function (q) { return q.t === 'artiste'; }).slice(0, 5), autres = g.filter(function (q) { return q.t !== 'artiste'; }), n = scene.length;
    return Promise.all([D.fonts.load(regle('--gras-titre', 800) + ' 100px ' + regle('--police-titre', 'sans-serif')), D.fonts.load('400 40px ' + regle('--police-texte', 'sans-serif')), charger('/assets/fait-main/grain.png'), charger('/assets/logo-flore-white.png')].concat(scene.map(function (q) { return charger(photo(trouve(ARTISTES, q.slug))); }))).then(function (r) {
      var c = D.createElement('canvas'), x = c.getContext('2d'), grain = r[2], logo = r[3], ph = r.slice(4), y; c.width = 1080; c.height = 1920;
      var gras = regle('--gras-titre', 800), fT = regle('--police-titre', 'sans-serif'), fP = regle('--police-texte', 'sans-serif'), police = function (t, p, e) { x.font = (p > 400 ? gras : p) + ' ' + t + 'px ' + (p > 400 ? fT : fP); try { x.letterSpacing = (e || 0) + 'px'; } catch (er) {} }, dis = function (t, a, b, coul) { x.fillStyle = coul || '#fff'; x.fillText(t, a, b); };
      x.fillStyle = grain ? '#085B8D' : '#0C5D8E'; x.fillRect(0, 0, 1080, 1920); if (grain) { x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, 1080, 1920); } x.textBaseline = 'alphabetic';
      police(108, 800, -3.8); dis('Mon programme', 72, 366); dis('à FLORE', 72, 461, '#DAEF52'); y = 520;
      if (n) { /* les visages, bord à bord */
        var l = 1080 / n, hh = n === 1 ? 620 : 520;
        ph.forEach(function (im, i) { if (!im) return; var s = Math.max(l / im.width, hh / im.height), sw = l / s, sh = hh / s; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) * .16, sw, sh, Math.round(l * i), y, Math.ceil(l), hh); });
        y += hh + 74; police(64, 800, -1.3); var li = '';
        scene.forEach(function (q, i) { var t = q.nom + (i < n - 1 ? ',' : ''), e = li ? li + ' ' + t : t; if (li && large(x, e, 64) > 936) { ecrire(x, li, 72, y, 64); y += 62; li = t; } else li = e; }); ecrire(x, li, 72, y, 64); y += 72;
      } else y = 620;
      autres.forEach(function (q) { if (y > 1405) return; var m = MOTS[mm[q.cle] || q.m] || '', w; police(44, 800, 0); dis(q.nom, 72, y); w = x.measureText(q.nom + ' ').width; police(44, 400, 0); if (72 + w + x.measureText(m).width < 1008) dis(m, 72 + w, y); y += 58; });
      /* le billet, au-dessus de la zone des boutons d'Instagram */
      x.fillStyle = '#F8F8F3'; x.fillRect(72, 1424, 936, 216); x.fillStyle = '#0C5D8E'; for (var t = 1440; t < 1636; t += 23) { x.beginPath(); x.arc(762, t, 4.5, 0, 7); x.fill(); }
      police(180, 800, -9); dis('17', 100, 1596, '#15395B'); police(64, 800, -1.3); dis('Samedi', 322, 1502, '#15395B'); dis('avril 2027', 322, 1564, '#15395B'); var pt = 34; do { police(pt--, 400, 0); } while (pt > 20 && x.measureText('Ainterexpo, Bourg-en-Bresse').width > 415); dis('Ainterexpo, Bourg-en-Bresse', 322, 1612, '#15395B');
      if (logo) { var cl = D.createElement('canvas'), y2 = cl.getContext('2d'), hl = Math.round(400 * logo.height / logo.width); cl.width = 400; cl.height = hl; y2.drawImage(logo, 0, 0, 400, hl); y2.globalCompositeOperation = 'source-in'; y2.fillStyle = '#15395B'; y2.fillRect(0, 0, 400, hl); x.drawImage(cl, 790, 1532 - 192 * hl / 800, 192, 192 * hl / 400); }
      return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', .9); });
    });
  }
  var MESSAGE = 'Tu viens avec moi ? Samedi 17 avril 2027, à Bourg-en-Bresse : FLORE, le premier festival sans gluten et sans lactose.';
  function envoyerImage() {
    var g = choses(), b = $('#pg-image'), t = b.textContent, fini = function () { b.disabled = false; b.textContent = t; }; if (!g.length) return; b.disabled = true; b.textContent = 'Un instant…';
    affiche(g).then(function (blob) {
      fini(); if (!blob) throw 0; var fi = new File([blob], 'mon-programme-flore.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [fi] })) navigator.share({ files: [fi], text: MESSAGE + ' ' + lien(g) }).catch(function (e) { if (!e || e.name !== 'AbortError') montrer(blob); }); else montrer(blob);
    }).catch(function () { fini(); mot('L’image n’a pas pu se faire. Le lien, lui, marche.'); });
  }
  function montrer(blob) { /* pas de menu de partage (ordinateur, navigateur d'Instagram) : l'image s'affiche, on la garde d'un appui long */
    var u = URL.createObjectURL(blob), z = $('#pg-apercu'); z.innerHTML = '<a href="' + u + '" download="mon-programme-flore.jpg"><img src="' + u + '" alt="Mon programme à FLORE, l’image à envoyer" width="1080" height="1920"></a><p class="t-note">Touche l’image pour la télécharger, ou garde le doigt dessus pour l’enregistrer.</p>'; z.hidden = false; z.scrollIntoView({ block: 'start', behavior: CALME.matches ? 'auto' : 'smooth' });
  }
  function partager(adr, t) {
    if (navigator.share) return navigator.share({ title: 'FLORE Festival', text: t, url: adr }).catch(function () {});
    var ko = function () { if (dessus() === 'onglet:journee') { var z = $('#pg-apercu'); z.hidden = false; z.innerHTML = '<p>Le lien à copier :</p><p class="adr">' + esc(adr) + '</p>'; } else mot('Copie l’adresse de la page'); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(adr).then(function () { mot('Le lien est copié'); }, ko); ko();
  }

  /* ---------- le plan : son moteur est dans plan.js, chargé quand on en a besoin ---------- */
  var planP = null;
  function chargerPlan() { return planP || (planP = new Promise(function (ok, ko) { var s = D.createElement('script'); s.src = '/programme/plan.js?v=' + VERSION; s.onload = ok; s.onerror = function () { planP = null; ko(); }; D.head.appendChild(s); })); }

  /* ---------- les touches ---------- */
  function ouvrir(nom, o) { /* le plan, par-dessus l'onglet où l'on est (et l'ancien nom « journee ») */
    o = o || {}; if (nom === 'journee') { versOnglet('journee'); return; }
    var id = 'feuille:' + nom, k = pile.indexOf(id), zone = o.zone, voir = function () { if (zone) chargerPlan().then(function () { W.PGPlan.voir(zone); }, function () {}); };
    if (dessus() === id) voir(); else if (k > -1) reculer({ puis: voir }, pile.length - 1 - k); else aller(id, o);
  }
  function versOnglet(q, b) {
    var id = 'onglet:' + q, n = pile.length, haut = function (el) { var d = $('.ecran-d,.feuille-d', el) || el; d.scrollTo({ top: 0, behavior: CALME.matches ? 'auto' : 'smooth' }); };
    if (q === 'tout') { if (n) reculer({}, n); else haut(accueil); return; }
    if (pile[0] === id) { if (n > 1) reculer({}, n - 1); else haut(ecran(id)); return; }
    var cote = ONGLETS.indexOf(q) > ONGLETS.indexOf(onglet()) ? 1 : -1, ok = function () { if (pile.length) changer(id, { cote: cote }); else aller(id, { cote: cote, source: b }); };
    if (n > 1) reculer({ sec: true, puis: ok }, n - 1); else ok();
  }
  D.addEventListener('click', function (e) {
    var t = e.target, q, k, cle; if (!t.closest) return;
    var simple = !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);
    if ((q = t.closest('[data-garder]'))) { e.preventDefault(); basculer(q.getAttribute('data-garder'), q); return; }
    if ((q = t.closest('[data-poser]'))) { cle = q.getAttribute('data-poser'); basculer(cle, q); k = $('#f-journee .feuille-d').scrollTop; dessinerJournee(); $('#f-journee .feuille-d').scrollTop = k; k = $('.coupon[data-cle="' + cle + '"]'); if (k) { anime(k, [{ transform: 'translateX(-24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: E }); $('a', k).focus({ preventScroll: true }); } return; }
    if ((q = t.closest('[data-oter]'))) { cle = q.getAttribute('data-oter'); apres(anime(q.closest('.coupon'), [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-40px)', opacity: 0 }], { duration: 160, easing: 'ease-in' }), function () { basculer(cle, q); dessinerJournee(); $('#f-journee h2').focus({ preventScroll: true }); }); return; }
    if ((q = t.closest('a[data-artiste]')) && simple) { k = q.getAttribute('data-artiste'); if (!trouve(ARTISTES, k)) return; e.preventDefault(); if (q.hasAttribute('data-cote')) passer(k, +q.getAttribute('data-cote')); else aller('artiste:' + k, { source: q }); return; }
    if ((q = t.closest('[data-aller]')) && simple) {
      k = q.getAttribute('data-bloc') || q.getAttribute('data-aller');   /* le plan range les bars avec le Jardin (data-bloc) : ici, ils ont leur propre écran */
      if (ONGLETS.indexOf(k) > -1) { e.preventDefault(); versOnglet(k, q); return; }
      if (!existe('lieu:' + k)) return; e.preventDefault(); if (q.hasAttribute('data-suite')) changer('lieu:' + k, { cote: 1 }); else aller('lieu:' + k, { source: q }); return;
    }
    if ((q = t.closest('[data-plan]')) && simple) { e.preventDefault(); if (q.classList.contains('h-plan') && feuille() === 'plan') { reculer(); return; } ouvrir('plan', { zone: q.getAttribute('data-plan') || null, source: q }); return; }
    if ((q = t.closest('[data-ong]'))) { versOnglet(q.getAttribute('data-ong'), q); return; }
    if (t.closest('[data-fermer]')) { reculer(); return; }
    if ((q = t.closest('[data-lire]'))) { $('.bio', fc).classList.remove('court'); k = $('.bio p:nth-child(2)', fc); q.remove(); if (k) { k.tabIndex = -1; k.focus({ preventScroll: true }); } return; }
    if ((q = t.closest('[data-yt]'))) { var i = D.createElement('iframe'), dv = D.createElement('div'); i.src = 'https://www.youtube-nocookie.com/embed/' + q.getAttribute('data-yt') + '?autoplay=1'; i.title = q.getAttribute('aria-label'); i.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'; i.allowFullscreen = true; dv.className = 'video'; dv.appendChild(i); q.replaceWith(dv); return; }
    if ((q = t.closest('[data-partager]'))) { var a = trouve(ARTISTES, q.getAttribute('data-partager')); partager(SITE + '/artistes/' + a.slug + '/', a.nom + ' au FLORE Festival, samedi 17 avril 2027 à Bourg-en-Bresse.'); return; }
    if (t.closest('#pg-lien')) { partager(lien(choses()), MESSAGE); return; }
    if (t.closest('#pg-image')) { envoyerImage(); return; }
    if (t.closest('[data-recu]')) { var g = gardes(), mm = moments(); recue.forEach(function (x) { if (g.indexOf(x.cle) < 0) g.push(x.cle); if (x.m) mm[x.cle] = x.m; }); note(CLE, g); note(CLE_M, mm); recue = null; coeurs(); compter(); dessinerJournee(); mot('C’est aussi ton programme, maintenant'); }
  });
  D.addEventListener('change', function (e) { var c = e.target.getAttribute && e.target.getAttribute('data-quand'); if (!c) return; var m = moments(); m[c] = e.target.value; note(CLE_M, m); dessinerJournee(); mot('C’est noté : ' + MOTS[e.target.value]); });
  D.addEventListener('keydown', function (e) {
    if (!pile.length || $('#ticketDrawer.open,#mobileMenu.open,.lgl-overlay.show,.lgl-overlay.open') || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'Escape') { reculer({}); return; }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && sorte(dessus()) === 'artiste' && !e.target.closest('input,select,iframe')) { e.preventDefault(); voisinArtiste(e.key === 'ArrowRight' ? 1 : -1); }
  }, true);   /* avant tout le monde : si la billetterie est ouverte, Échap ne ferme qu'elle */
  D.addEventListener('input', function (e) { if (e.target.id !== 'pg-q') return; var v = e.target.value.trim().toLowerCase(); $$('.gens[data-stands] li').forEach(function (l) { l.hidden = !!v && l.textContent.toLowerCase().indexOf(v) < 0; }); });

  /* menu du site au téléphone : on se sert du sien. Et tous les liens Billetterie ouvrent la même fenêtre de vente, sans changer de page. */
  var menu = $('#mobileMenu'), bm = $('#pg-menu');
  bm.addEventListener('click', function () { var t = $('#navToggle'); if (t) t.click(); });
  if (menu && W.MutationObserver) menu.inert = !menu.classList.contains('open');   /* fermé, le menu ne prend pas les tabulations */
  if (menu && W.MutationObserver) new MutationObserver(function () { var o = menu.classList.contains('open'); menu.inert = !o; B.classList.toggle('pg-menu', o); bm.setAttribute('aria-expanded', o); bm.setAttribute('aria-label', o ? 'Fermer le menu' : 'Menu du site'); }).observe(menu, { attributes: true, attributeFilter: ['class'] });
  $$('a[href="/#billetterie"]').forEach(function (a) { a.setAttribute('data-open-drawer', ''); });

  /* =====================================================================
     Ce qui arrive des données : nouveaux artistes, horaires, causeries, exposants
     ===================================================================== */
  function coeur(cle) { return '<button type="button" class="garder" data-garder="' + cle + '">' + svg('coeur') + '</button>'; }
  function carte(a, grande) { return '<li class="carte" data-a="' + a.slug + '"><a href="/artistes/' + a.slug + '/" data-artiste="' + a.slug + '"><span class="c-photo"><img src="' + esc(photo(a)) + '" alt="" width="720" height="900" decoding="async"></span><span class="c-leg"><span class="c-nom">' + nomH(a) + '</span>' + (grande ? '<span class="c-genre">' + esc(a.genres).replace(/(\S+-\S+)/g, '<span class="tenu">$1</span>') + '</span><span class="c-quand">' + esc(a.heure || 'Horaire à venir') + '</span>' : a.heure ? '<span class="c-quand">' + esc(a.heure) + '</span>' : '') + '</span></a>' + coeur('artiste:' + a.slug) + '</li>'; }
  function remplir() {
    var c = $('#pg-talks');
    if (TALKS.length) { c.hidden = false; $('#pg-talks-bientot').hidden = true; c.innerHTML = TALKS.map(function (a) { return '<li><a href="/causeries/' + a.slug + '/"><b>' + esc(a.titre) + '</b><br>' + esc([heure(a.heure) ? a.heure : 'Horaire à venir'].concat((a.intervenants || []).map(function (i) { return i.nom; })).filter(Boolean).join(', ')) + '</a>' + coeur('causerie:' + a.slug) + '</li>'; }).join(''); }
    ['jardin', 'boutique', 'bien-etre'].forEach(function (z) {
      var u = $('[data-stands="' + z + '"]'), l = EXPOS.filter(function (a) { return (a.espace || (/bien|cocon/i.test(a.zone) ? 'bien-etre' : /boutique/i.test(a.zone) ? 'boutique' : 'jardin')) === z; }).sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr'); }); if (!u || !l.length) return;
      u.hidden = false; $$('[data-bientot="' + z + '"]').forEach(function (b) { b.hidden = true; });
      u.innerHTML = l.map(function (a) { var i = a.logo_url || a.photo_url; return '<li>' + (i ? '<img src="' + esc(i) + '" alt="" loading="lazy"' + (a.logo_url ? ' class="logo"' : '') + '>' : '') + '<a href="/nos-exposants/' + a.slug + '/"><b>' + esc(a.nom) + '</b><br>' + esc(a.activite || a.zone || '') + '</a>' + coeur('exposant:' + a.slug) + '</li>'; }).join('');
    });
    $('#pg-cherche').hidden = EXPOS.length < 10;
  }
  var pret = Promise.all(['artistes', 'talks', 'exposants'].map(function (n) { return lire('/assets/data/' + n + '.json'); })).then(function (r) {
    var ok = function (a) { return a && a.slug && !a.test; }, l = (r[0] || []).filter(ok);
    if (l.length) {
      COMPLETS = l; var n = l.map(leger);
      if (JSON.stringify(n) !== JSON.stringify(ARTISTES)) { ARTISTES = n; $$('[data-artistes]').forEach(function (u) { var g = u.getAttribute('data-artistes') === 'grandes'; u.innerHTML = n.map(function (a) { return carte(a, g); }).join(''); }); $('#pg-horaires').textContent = n.some(function (a) { return a.heure; }) ? 'Les horaires sont là' : 'Horaires à venir'; }
    }
    TALKS = (r[1] || []).filter(ok); EXPOS = (r[2] || []).filter(ok); remplir(); coeurs(); compter(); jourJ(); if (dessus() === 'onglet:journee') dessinerJournee();
  });

  /* =====================================================================
     Le jour J : éteint jusqu'au 17 avril 2027. Essai, sur cet ordinateur seulement : ?jourj=15h10
     ===================================================================== */
  function maintenant() {
    var m = LOCAL && /[?&]jourj=(\d{1,2})h(\d{2})/.exec(DEPART), p = {}; if (m) return { jour: 0, min: +m[1] * 60 + +m[2] };
    try { new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = +x.value; }); } catch (e) { var d = new Date(); p = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), minute: d.getMinutes() }; }
    return { jour: Math.round((Date.UTC(2027, 3, 17) - Date.UTC(p.year, p.month - 1, p.day)) / 864e5), min: p.hour * 60 + p.minute };
  }
  function jourJ() {
    var n = maintenant(), j = $('#pg-jours'), z = $('#pg-jourj'), h, l, la, s;
    j.hidden = n.jour < 1; if (n.jour > 0) j.textContent = n.jour === 1 ? 'C’est demain' : 'Dans ' + n.jour + ' jours';
    B.classList.toggle('jour-j', n.jour === 0); z.hidden = n.jour !== 0; if (n.jour !== 0) return;
    l = ARTISTES.concat(TALKS.map(function (t) { return { nom: t.titre, heure: heure(t.heure) }; })).filter(function (a) { return a.heure; }).sort(function (a, b) { return minutes(a.heure) - minutes(b.heure); });
    la = l.filter(function (a) { return minutes(a.heure) <= n.min && n.min < minutes(a.heure) + 15;   /* on n'invente pas de durée : seulement le quart d'heure qui suit le début annoncé */
    })[0]; s = l.filter(function (a) { return minutes(a.heure) > n.min; })[0];
    h = '<p class="t-info">' + (n.min < 660 ? 'C’est aujourd’hui. Les portes ouvrent à 11h.' : n.min >= 1320 ? 'Merci, et à bientôt.' : la ? 'Ça commence : ' + esc(la.nom) : 'C’est ouvert, jusqu’à 22h.') + '</p>';
    if (s && n.min < 1320) h += '<p>Ensuite, à ' + esc(s.heure) + ' : ' + esc(s.nom) + '</p>';
    h += '<button type="button" class="lien" data-plan=""><span>Où est quoi ? Le plan</span></button>'; if (z.innerHTML !== h) z.innerHTML = h;
  }
  setInterval(function () { if (!D.hidden) jourJ(); }, 30000);
  D.addEventListener('visibilitychange', function () { if (!D.hidden) jourJ(); });

  /* ---------- sans réseau, et sur l'écran d'accueil ---------- */
  function reseau() { var p = $('#pg-hors'), h = navigator.onLine !== false; if (p.hidden === h) return; p.hidden = h; W.dispatchEvent(new Event('resize')); /* le plan se recadre dans la place qui reste */ }
  W.addEventListener('online', reseau); W.addEventListener('offline', reseau); reseau();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || LOCAL)) W.addEventListener('load', function () { setTimeout(function () { navigator.serviceWorker.register('/programme/sw.js', { scope: '/programme/' }).then(function () { return navigator.serviceWorker.ready; }).then(function () { $('#pg-pret').hidden = false; }).catch(function () {}); }, 1500); });
  var prop = null, bi = $('#pg-installer');
  if (W.matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('#pg-poche').hidden = true; else if (/iPhone|iPad/.test(navigator.userAgent)) $('#pg-ios').hidden = false;
  W.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prop = e; bi.hidden = false; });
  bi.addEventListener('click', function () { if (prop) { prop.prompt(); prop.userChoice.then(function () { prop = null; bi.hidden = true; }); } });
  W.addEventListener('appinstalled', function () { $('#pg-poche').hidden = true; });

  /* ---------- départ ---------- */
  W.PG = { aller: function (v) { if (ONGLETS.indexOf(v) > -1) versOnglet(v); else aller('lieu:' + v); }, ouvrir: ouvrir, fermer: reculer, esc: esc, url: url, anime: anime, coeur: coeur, coeurs: coeurs, gardes: gardes, feuille: feuille, CALME: CALME, GRAND: GRAND };
  function mesurer() { var n = $('#nav'); if (GRAND.matches && n && n.offsetHeight) B.style.setProperty('--nav', n.offsetHeight + 'px'); plaque(); }
  mesurer(); W.addEventListener('resize', mesurer); figer(); coeurs(); compter(); jourJ(); if (D.fonts && D.fonts.ready) D.fonts.ready.then(plaque);
  /* « ta place » : la salle est éteinte, puis la lumière s'allume sur un fauteuil quand on arrive devant */
  (function () { var f = $('#pg-siege'); if (!f) return; if (!W.IntersectionObserver) { f.classList.add('oui'); return; } var io = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { io.disconnect(); setTimeout(function () { f.classList.add('oui'); }, 220); } }, { root: accueil, threshold: .5 }); io.observe(f); })();
  /* les anciens liens arrivent au bon endroit, avec l'accueil dessous : le bouton retour y mène */
  (function () {
    var P = new URLSearchParams(DEPART), v = P.get('vue'), pose = function (id, o) { try { H.replaceState({ pile: [] }, '', url({})); } catch (e) {} if (id) aller(id, o); };
    if (H.state && H.state.pile && H.state.pile.length && !P.has('journee')) { var p0 = H.state.pile.filter(existe); p0.forEach(function (id) { entrer(id, { sec: true, zone: P.get('plan') || null }); }); if (p0.length) return; }
    if (P.has('journee')) { recue = lireLien(P.get('journee')); if (!recue.length) recue = null; pose('onglet:journee', { sec: true }); }
    else if (P.has('artiste')) pose('artiste:' + P.get('artiste'), { sec: true });
    else if (P.has('plan')) pose('feuille:plan', { sec: true, zone: P.get('plan') || null });
    else if (v) pose(vue(v), { sec: true });
    else try { H.replaceState({ pile: [] }, '', location.href); } catch (e) {}
  })();
  W.addEventListener('load', function () { (W.requestIdleCallback || function (f) { setTimeout(f, 1500); })(function () { chargerPlan().then(function () { W.PGPlan.preparer(); }, function () {}); }, { timeout: 4000 }); });
})();
