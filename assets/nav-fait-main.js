/* Avec un lien du type /page/#ancre, le navigateur scroll jusqu'à l'ancre dès
   le chargement. Comme html{scroll-behavior:smooth} est actif partout, ce saut
   initial s'anime au lieu d'être instantané, et le toggle "scrolled" de la nav
   (qui déclenche sa propre transition de fond/forme) se déclenche pendant ce
   scroll animé au lieu d'être déjà dans son état final à l'affichage : la nav
   se "déplie" visiblement au chargement. On désactive le smooth scroll le
   temps de ce saut initial uniquement, avant que le navigateur ne l'effectue. */
if (location.hash) {
  document.documentElement.style.scrollBehavior = 'auto';
  window.addEventListener('load', function () {
    setTimeout(function () { document.documentElement.style.scrollBehavior = ''; }, 50);
  });
}

/* FLORE · provenance des ventes (23/12/2026). À l'arrivée sur le site, on note d'où vient la
   visite (lien ?o=, sinon utm_source + utm_campaign, sinon le site d'où l'on vient : instagram,
   facebook, google, e-mail…) dans sessionStorage « flore_o ». Le module Weezevent de l'accueil
   la reçoit en paramètre o= (colonne « Origine » des exports). Navigation interne ou visite
   directe : la valeur déjà notée est gardée. Rien n'est gardé après la fermeture de l'onglet,
   aucune donnée personnelle. Même logique dans i18n/template.html (accueils en langues). */
(function () {
  try {
    var q = location.search, o = null;
    var m = /[?&]o=([a-z0-9-]{1,30})(?:&|$)/.exec(q);
    if (m) o = m[1];
    else {
      var par = function (k) {
        var r = new RegExp('[?&]' + k + '=([^&#]*)').exec(q);
        try { return r ? decodeURIComponent(r[1].replace(/\+/g, ' ')) : ''; } catch (e) { return ''; }
      };
      var src = par('utm_source'), camp = par('utm_campaign');
      if (src || camp) o = (src && camp) ? src + '-' + camp : (src || camp);
      else if (document.referrer) {
        var ref = document.referrer, h = '';
        if (ref.indexOf('android-app://com.instagram') === 0) h = 'instagram.com';
        else { try { h = new URL(ref).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) {} }
        if (h && h !== location.hostname.replace(/^www\./, '')) {
          var fin = function (d) { return h === d || h.slice(-(d.length + 1)) === '.' + d; };
          if (/^(mail|webmail)\./.test(h) || fin('outlook.live.com') || fin('mail.yahoo.com')) o = 'email';
          else if (fin('instagram.com')) o = 'instagram';
          else if (fin('facebook.com') || fin('fb.com') || fin('fb.me') || fin('messenger.com')) o = 'facebook';
          else if (/(^|\.)google\.[a-z.]{2,6}$/.test(h)) o = 'google';
          else if (fin('bing.com')) o = 'bing';
          else if (fin('qwant.com')) o = 'qwant';
          else if (fin('ecosia.org')) o = 'ecosia';
          else if (fin('duckduckgo.com')) o = 'duckduckgo';
          else if (/(^|\.)yahoo\.[a-z.]{2,6}$/.test(h)) o = 'yahoo';
          else if (fin('tiktok.com')) o = 'tiktok';
          else if (fin('linkedin.com') || fin('lnkd.in')) o = 'linkedin';
          else if (fin('t.co') || fin('twitter.com') || fin('x.com')) o = 'x';
          else if (fin('youtube.com') || fin('youtu.be')) o = 'youtube';
          else if (/(^|\.)pinterest\.[a-z.]{2,6}$/.test(h) || fin('pin.it')) o = 'pinterest';
          else if (/brevo|sendibt|sendinblue/.test(h)) o = 'newsletter';
          else o = 'ref-' + h;
        }
      }
      if (o) o = o.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 30).replace(/-+$/, '');
    }
    if (o) sessionStorage.setItem('flore_o', o);
  } catch (e) {}
})();

/* FLORE Festival · navigation partagée (méga-menu) injectée sur toutes les pages FR.
   Une seule source : modifier le menu ici se répercute partout. */
(function () {
  var p = location.pathname;
  if (p.indexOf('/en/') === 0) return; // les pages EN ont leur propre nav

  var onHome = (p === '/' || p === '/index.html' || p === '');
  var h = function (id) { return onHome ? '#' + id : '/#' + id; };
  // « Fait main » (refonte 2026) : body.fm active les dessins peints ; sans cette classe, rien ne change.
  var fm = !!(document.body && document.body.classList.contains('fm'));
  if (fm) document.documentElement.classList.add('fm-js'); // le script du menu tourne : les images lourdes peuvent attendre l'approche
  var signe = function (n) { return '<svg class="d ' + n + '" aria-hidden="true"><use href="/assets/fait-main/signes.svg#' + n + '"/></svg>'; };
  var caret = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  if (fm) caret = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 8.2c2.5 3 4.9 5.6 7.6 8 2.1-2.5 4.6-5 7.1-8.5"/></svg>';
  var cur = function (href) { return p === href ? ' aria-current="page"' : ''; };
  var mLink = function (href, label) { return '<a href="' + href + '"' + cur(href) + '>' + label + '</a>'; };
  var flag = function (country) { return fm ? '' : '<img class="lang-flag" src="https://enjoylife.b-cdn.net/Flore/web/drapeau-' + country + '-flore-festival.webp" alt="" loading="lazy">'; };
  var proIco = function (name) { return fm ? '' : '<img class="dropdown-ico" src="https://enjoylife.b-cdn.net/Flore/web/' + name.replace(/^picto-flore-/, 'picto-').replace(/\.png$/, '-flore-festival.webp') + '" alt="" loading="lazy">'; };

  function item(href, ico, title, desc) {
    var icoHtml = '';
    return '<a href="' + href + '"' + cur(href) + '>' + icoHtml +
      '<span class="dd-tt"><b>' + title + '</b><em>' + desc + '</em></span></a>';
  }

  var logo = '<a href="/" class="logo" aria-label="FLORE Festival, accueil"><img class="logo-img logo-un" src="/assets/fait-main/logo-marine.svg" alt="FLORE" width="2019" height="875" onerror="this.onerror=null;this.src=\'/assets/logo-flore-black.png\'"></a>';
  // Flèche épurée plutôt qu'un picto bitmap (trop flou à cette petite taille) :
  // même flèche SVG que le bouton "Réserver ma place" du hero, pour rester cohérent.
  var arrowIco = '<svg class="btn-ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>';
  if (fm) arrowIco = signe('fleche');
  // Sur l'accueil, le bouton Billetterie ouvre directement le tiroir Weezevent
  // (acheteur "chaud", 0 friction) au lieu de scroller vers la section.
  // data-open-drawer est écouté par délégation dans le script du tiroir (index.html).
  // <button> (pas <a href="#billetterie">) pour l'accueil : un ancien script
  // de scroll doux sur tous les a[href^="#"] du site interceptait aussi ce
  // lien et scrollait vers la section en plus d'ouvrir le tiroir (2026-08-11).
  var billetBtn = onHome
    ? '<button type="button" class="btn btn-sun" data-open-drawer>Billetterie' + arrowIco + '</button>'
    : '<a href="' + h('billetterie') + '" class="btn btn-sun">Billetterie' + arrowIco + '</a>';
  // Téléphone : Billets et Programme, deux vrais boutons à côté du menu, visibles dans les trois états (haut de page, défilé, menu ouvert).
  var billetIconBtn = onHome
    ? '<button type="button" class="nav-ticket-mobile" data-open-drawer aria-label="Billetterie">Billets</button>'
    : '<a href="' + h('billetterie') + '" class="nav-ticket-mobile" aria-label="Billetterie">Billets</a>';
  var progIconBtn = '<a href="/programme/" class="nav-highlight nav-highlight-mobile"' + cur('/programme/') + '>Programme</a>';

  // Ouverture/fermeture du menu mobile : centralisé ici (plutôt que dupliqué
  // par page) pour ne plus jamais l'oublier sur une nouvelle page.
  function wireMobileToggle() {
    var toggle = document.getElementById('navToggle');
    var menu = document.getElementById('mobileMenu');
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-controls', 'mobileMenu');
    toggle.setAttribute('aria-expanded', 'false');
    function setOpen(open) {
      menu.classList.toggle('open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    }
    toggle.addEventListener('click', function () { setOpen(!menu.classList.contains('open')); });
    menu.querySelectorAll('a, button').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
  }

  // Bouton flottant "Billetterie" fixé en bas de l'écran sur mobile, sur
  // toutes les pages : masqué tant que le hero (avec son propre bouton
  // "Réserver ma place") est visible, et masqué à nouveau une fois sur la
  // section #billetterie (widget Weezevent), pour ne jamais faire doublon.
  function addMobileFloatCta() {
    // <button> sur l'accueil (ouvre le tiroir), <a> ailleurs (navigue vers
    // /#billetterie) : même raison que billetBtn plus haut.
    var cta = document.createElement(onHome ? 'button' : 'a');
    if (onHome) cta.setAttribute('type', 'button');
    else cta.href = h('billetterie');
    cta.className = 'mobile-cta-float';
    cta.id = 'mobileCtaFloat';
    cta.innerHTML = 'Réserver ma place' + arrowIco;
    if (onHome) cta.setAttribute('data-open-drawer', '');
    document.body.appendChild(cta);
    // #accueil / #billetterie n'existent pas encore dans le DOM à ce stade
    // (ce script tourne avant que le reste de la page ne soit parsé) :
    // on attend DOMContentLoaded.
    document.addEventListener('DOMContentLoaded', function () {
      var heroTarget = document.getElementById('accueil');
      var billetTarget = document.getElementById('billetterie');
      if (!('IntersectionObserver' in window)) return;
      var heroVisible = !!heroTarget; // avant la 1ère mesure, on suppose le hero visible s'il existe
      var billetVisible = false;
      function update() {
        cta.classList.toggle('is-hidden', heroVisible || billetVisible);
      }
      if (heroTarget) {
        new IntersectionObserver(function (entries) {
          heroVisible = entries[0].isIntersecting;
          update();
        }, { threshold: 0 }).observe(heroTarget);
      }
      if (billetTarget) {
        new IntersectionObserver(function (entries) {
          billetVisible = entries[0].isIntersecting;
          update();
        }, { threshold: 0.15 }).observe(billetTarget);
      }
      update();
    });
  }

  // Le Guide FLORE (recherche SG/SL) est pensé comme un outil quasi indépendant :
  // pas de mega-menu festival, juste un pont léger vers le site principal (2026-07-04).
  // Exception : la page carte /guide/ elle-même reprend le nav complet du site (2026-08-11).
  var isGuideEcosystem = p.indexOf('/guide/') === 0 && p !== '/guide/' && p !== '/guide/index.html';
  if (isGuideEcosystem) {
    var navLite =
      '<nav class="nav" id="nav"><div class="wrap"><div class="nav-inner">' +
        logo +
        '<div class="nav-links">' +
          '<a href="/">Le Festival FLORE</a>' +
          '<div class="nav-item"><button class="nav-trigger" aria-expanded="false">' + flag('france') + ' FR ' + caret + '</button>' +
            '<div class="dropdown dd-right">' +
              '<a href="/en/">' + flag('angleterre') + ' English</a>' +
              '<a href="/italia/">' + flag('italia') + ' Italiano</a>' +
              '<a href="/deutschland/">' + flag('allemagne') + ' Deutsch</a>' +
              '<a href="/espana/">' + flag('espagne') + ' Español</a>' +
            '</div></div>' +
          billetBtn +
        '</div>' +
        '<div class="nav-mobile-actions">' + billetIconBtn +
          '<button class="nav-toggle" id="navToggle" aria-label="Ouvrir le menu"><span></span><span></span><span></span></button></div>' +
      '</div></div></nav>' +
      '<div class="mobile-menu" id="mobileMenu">' +
        billetBtn +
        '<a class="m-sub" href="/">Le Festival FLORE</a>' +
        '<span class="m-label">Autres langues</span>' +
        '<a class="m-sub" href="/en/">' + flag('angleterre') + ' English</a>' +
        '<a class="m-sub" href="/italia/">' + flag('italia') + ' Italiano</a>' +
        '<a class="m-sub" href="/deutschland/">' + flag('allemagne') + ' Deutsch</a>' +
        '<a class="m-sub" href="/espana/">' + flag('espagne') + ' Español</a>' +
      '</div>';
    var mountLite = document.getElementById('site-nav');
    if (mountLite) mountLite.outerHTML = navLite;
    else document.body.insertAdjacentHTML('afterbegin', navLite);
    wireMobileToggle();
    addMobileFloatCta();
    return;
  }

  var nav =
    '<nav class="nav" id="nav"><div class="wrap"><div class="nav-inner">' +
      logo +
      '<div class="nav-links">' +
        '<div class="nav-item"><a class="nav-trigger" href="' + h('festival') + '">Le festival ' + caret + '</a>' +
          '<div class="dropdown mega">' +
            item(h('festival'), 'https://enjoylife.b-cdn.net/Flore/web/picto-concept-flore-festival.webp', 'Le concept', 'La promesse, en deux mots') +
            item(h('espaces'), 'https://enjoylife.b-cdn.net/Flore/web/picto-espaces-flore-festival.webp', 'Les espaces', 'Les 6 univers du festival') +
            item(h('public'), 'https://enjoylife.b-cdn.net/Flore/web/picto-public-flore-festival.webp', 'Pour qui ?', 'Une fête pour tout le monde') +
            item('/a-propos/', 'https://enjoylife.b-cdn.net/Flore/web/picto-equipe-flore-festival.webp', 'Qui sommes-nous ?', 'L\'histoire &amp; l\'équipe') +
            item('/sans-gluten-sans-lactose/', 'https://enjoylife.b-cdn.net/Flore/web/picto-gluten-flore-festival.webp', 'Sans gluten et sans lactose', 'Notre engagement santé') +
            item('/partenaires/', 'https://enjoylife.b-cdn.net/Flore/web/picto-engages-flore-festival.webp', 'Nos partenaires', 'Ils rendent FLORE possible') +
            item('/causeries/', 'https://enjoylife.b-cdn.net/Flore/web/picto-causeries-flore-festival.webp', 'Les Causeries de Flore', 'Parler santé et mieux-vivre').replace('<a ', '<a style="grid-column:1/-1" ') +
          '</div></div>' +
        '<div class="nav-item"><a class="nav-trigger" href="/infos-pratiques/"' + cur('/infos-pratiques/') + '>Infos pratiques ' + caret + '</a>' +
          '<div class="dropdown mega">' +
            item('/infos-pratiques/#acces', 'https://enjoylife.b-cdn.net/Flore/web/picto-voiture-flore-festival.webp', 'Accès &amp; transport', 'Voiture, train, avion, bus') +
            item('/sejour/#dormir', 'https://enjoylife.b-cdn.net/Flore/web/picto-loger-flore-festival.webp', 'Se loger', 'Hôtels, gîtes et bons plans') +
            item('/infos-pratiques/#sur-place', 'https://enjoylife.b-cdn.net/Flore/web/picto-sur-place-flore-festival.webp', 'Sur place', 'Horaires, restauration, services') +
            item('/infos-pratiques/#accessibilite', 'https://enjoylife.b-cdn.net/Flore/web/picto-accessibilite-flore-festival.webp', 'Accessibilité', 'PMR &amp; le Cocon') +
            item('/infos-pratiques/#securite', 'https://enjoylife.b-cdn.net/Flore/web/picto-medical-flore-festival.webp', 'Sécurité &amp; prévention', 'Dispositif &amp; écoute') +
            item('/sejour/', 'https://enjoylife.b-cdn.net/Flore/web/picto-weekend-flore-festival.webp', 'Le week-end', 'Prolonger la fête dans l\'Ain') +
          '</div></div>' +
        '<a href="/faq/"' + cur('/faq/') + '>FAQ</a>' +
        '<div class="nav-item"><button class="nav-trigger" aria-expanded="false">' + flag('france') + ' FR ' + caret + '</button>' +
          '<div class="dropdown dd-right">' +
            '<a href="/en/">' + flag('angleterre') + ' English</a>' +
            '<a href="/italia/">' + flag('italia') + ' Italiano</a>' +
            '<a href="/deutschland/">' + flag('allemagne') + ' Deutsch</a>' +
            '<a href="/espana/">' + flag('espagne') + ' Español</a>' +
          '</div></div>' +
        '<div class="nav-item"><button class="nav-trigger nav-espace-pro" aria-expanded="false">Espace Pro ' + caret + '</button>' +
          '<div class="dropdown dd-right">' +
            '<a href="/devenir-partenaire/">' + proIco('picto-flore-engages.png') + 'Devenir partenaire</a>' +
            '<a href="/exposants/">' + proIco('picto-flore-jardin.png') + 'Demander un stand</a>' +
            '<a href="/benevoles/">' + proIco('picto-flore-equipe.png') + 'Devenir bénévole</a>' +
            '<a href="/club-influence/">' + proIco('picto-flore-bienveillance.png') + 'Club Influence</a>' +
            '<a href="/presse/">' + proIco('picto-flore-causeries.png') + 'Espace presse</a>' +
            '<a href="https://espace.flore-festival.fr/" class="dd-connexion">Se connecter à mon espace →</a>' +
          '</div></div>' +
        '<a href="/programme/" class="nav-highlight"' + cur('/programme/') + '>Programme</a>' +
        billetBtn +
      '</div>' +
      '<div class="nav-mobile-actions">' + progIconBtn + billetIconBtn +
        '<button class="nav-toggle" id="navToggle" aria-label="Ouvrir le menu"><span></span><span></span><span></span></button></div>' +
    '</div></div></nav>' +
    // Menu mobile allégé (20/12/2026) : un écran au lieu de trois.
    // Billetterie en tête, 6 entrées pour le public, l'Espace pro en petit,
    // les langues en une ligne. Le reste (espaces, accès détaillé, week-end,
    // Club Influence...) vit dans le pied de page et sur les pages elles-mêmes.
    '<div class="mobile-menu" id="mobileMenu" aria-label="Menu">' +
      '<div class="m-achat">' + billetBtn + '<a href="/programme/" class="m-programme btn"' + cur('/programme/') + '>Programme</a></div>' +
      '<nav class="m-main" aria-label="Menu principal">' +
        mLink('/infos-pratiques/', 'Infos pratiques') +
        mLink('/sejour/#dormir', 'Se loger') +
        mLink('/faq/', 'Questions fréquentes') +
        mLink(h('festival'), 'Le festival') +
        mLink('/sans-gluten-sans-lactose/', 'Sans gluten et sans lactose') +
        mLink('/partenaires/', 'Nos partenaires') +
      '</nav>' +
      '<div class="m-pro">' +
        '<p class="m-titre">Espace pro</p>' +
        '<div class="m-pro-liens">' +
          mLink('/exposants/', 'Exposants') +
          mLink('/devenir-partenaire/', 'Devenir partenaire') +
          mLink('/benevoles/', 'Bénévoles') +
          mLink('/presse/', 'Presse') +
        '</div>' +
        '<a class="m-connexion" href="https://espace.flore-festival.fr/">Se connecter à mon espace</a>' +
      '</div>' +
      '<div class="m-langues" aria-label="Langue du site">' +
        '<a href="/" lang="fr" aria-current="true">FR</a>' +
        '<a href="/en/" lang="en">EN</a>' +
        '<a href="/italia/" lang="it">IT</a>' +
        '<a href="/deutschland/" lang="de">DE</a>' +
        '<a href="/espana/" lang="es">ES</a>' +
      '</div>' +
    '</div>';

  // Ancres de la même page : défilement doux sans « # » dans l'adresse (adresses propres, 15/12/2026)
  document.addEventListener('click', function (ev) {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1), cible = id && document.getElementById(id);
    if (!cible) return;
    ev.preventDefault();
    cible.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });

  var mount = document.getElementById('site-nav');
  if (mount) mount.outerHTML = nav;
  else document.body.insertAdjacentHTML('afterbegin', nav);
  wireMobileToggle();
  addMobileFloatCta();
})();
