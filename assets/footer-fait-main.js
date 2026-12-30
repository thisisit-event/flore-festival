/* FLORE Festival · footer partagé (injecté sur toutes les pages FR principales).
   Une seule source : modifier le footer ici se répercute partout.
   Les pages /guide/ gardent leur propre footer allégé (écosystème à part, cf. nav.js). */
(function () {
  var p = location.pathname;
  if (p.indexOf('/en/') === 0) return; // les pages EN ont leur propre footer (i18n/template.html)
  // écosystème Guide : footer allégé propre à chaque fiche, sauf la page carte /guide/ elle-même (2026-08-11)
  if (p.indexOf('/guide/') === 0 && p !== '/guide/' && p !== '/guide/index.html') return;

  var onHome = (p === '/' || p === '/index.html' || p === '');
  var h = function (id) { return onHome ? '#' + id : '/#' + id; };
  // Le tiroir de don (widget HelloAsso) n'existe en dur que sur l'accueil et
  // sur /sans-gluten-sans-lactose/ : sur ces pages, le bouton du footer
  // l'ouvre directement (0 navigation). Ailleurs, on renvoie vers l'accueil
  // qui ouvre le tiroir automatiquement à l'arrivée (voir script du tiroir
  // dans index.html), plutôt que de scroller vers une section.
  var hasLocalDonDrawer = onHome || p === '/sans-gluten-sans-lactose/' || p === '/sans-gluten-sans-lactose/index.html';
  var donBtnHtml = hasLocalDonDrawer
    ? '<button type="button" class="sf-don" data-open-don-drawer>' + 'Faire un don</button>'
    : '<a href="' + h('don') + '" class="sf-don">' + 'Faire un don</a>';
  var lang = function (href, label, name) {
    return '<a href="' + href + '" lang="' + label.toLowerCase() + '" title="' + name + '"' + (href === '/' ? ' aria-current="true"' : '') + '>' + label + '</a>';
  };

  var footer =
    '<footer class="sf">' +
      '<div class="wrap">' +
        '<div class="sf-top">' +
          '<div class="sf-brand">' +
            '<a href="/" class="sf-logo" aria-label="FLORE Festival, accueil"><img src="/assets/fait-main/logo-marine.svg" alt="FLORE" width="2019" height="875" loading="lazy" style="filter:brightness(0) invert(1)"></a>' +
            '<p>Le premier festival sans gluten <span class="tenu">et sans lactose.</span></p>' +
            '<p>Samedi 17\u00a0avril\u00a02027, <span class="tenu">de 11h\u00a0à\u00a022h</span><br>Ainterexpo, <span class="tenu">Bourg-en-Bresse</span></p>' +
          '</div>' +
          '<div class="sf-nl">' +
          '<div class="sf-nl-text">' +
            '<h3>Les annonces FLORE <span class="sf-nowrap">en avant-première</span></h3>' +
            '<p>Programmation, billetterie, nouveautés\u00a0: une newsletter, jamais de spam.</p>' +
          '</div>' +
            '<form id="footerSignupForm" action="https://api.web3forms.com/submit" method="POST">' +
              '<input type="hidden" name="access_key" value="0a67bd04-221b-4244-b5cb-796ec8dca7a9">' +
              '<input type="hidden" name="subject" value="🌼 FLORE Newsletter · Nouvelle inscription (footer)">' +
              '<input type="hidden" name="from_name" value="Footer FLORE">' +
              '<input type="checkbox" name="botcheck" style="display:none" tabindex="-1" autocomplete="off">' +
              '<input type="email" name="email" placeholder="ton@email.com" required autocomplete="email" aria-label="Adresse email">' +
              '<button type="submit">S\'inscrire</button>' +
            '</form>' +
            '<p class="sf-nl-legal">Désinscription à tout moment. <button type="button" class="lgl-link" data-legal="confidentialite">Confidentialité</button></p>' +
            '<div id="footerSignupSuccess" class="sf-nl-ok" hidden>Inscrit·e, à bientôt !</div>' +
          '</div>' +
        '</div>' +
        '<div class="sf-main">' +
          // Colonnes regroupées par public (20/12/2026) : d'abord ce qui sert
          // au festivalier (billet, venue, réponses), puis le festival, puis l'Espace pro.
          '<nav class="sf-col" aria-label="Venir au festival">' +
            '<h4>Venir au festival</h4>' +
            '<ul>' +
              // Sur l'accueil, il n'y a pas de section #billetterie : le lien ouvre le tiroir.
              '<li><a href="' + h('billetterie') + '" class="sf-billet"' + (onHome ? ' data-open-drawer' : '') + '>Billetterie</a></li>' +
              '<li><a href="/programme/">Programme</a></li>' +
              '<li><a href="/infos-pratiques/">Infos pratiques</a></li>' +
              '<li><a href="/faq/">Questions fréquentes</a></li>' +
              '<li><a href="/sans-gluten-sans-lactose/">Sans gluten et sans lactose</a></li>' +
            '</ul>' +
          '</nav>' +
          '<nav class="sf-col" aria-label="Le festival">' +
            '<h4>Le festival</h4>' +
            '<ul>' +
              '<li><a href="' + h('festival') + '">Le concept</a></li>' +
              '<li><a href="/causeries/">Les Causeries</a></li>' +
              '<li><a href="/a-propos/">Qui sommes-nous</a></li>' +
              '<li><a href="/partenaires/">Nos partenaires</a></li>' +
              '<li><a href="/sejour/"><span class="tenu">Le week-end</span> dans l\'Ain</a></li>' +
              '<li><a href="/guide/">Guide FLORE</a></li>' +
            '</ul>' +
          '</nav>' +
          '<nav class="sf-col sf-col-pro" aria-label="Espace pro">' +
            '<h4>Espace pro</h4>' +
            '<ul>' +
              '<li><a href="/exposants/">Exposants</a></li>' +
              '<li><a href="/devenir-partenaire/">Devenir partenaire</a></li>' +
              '<li><a href="/benevoles/">Bénévoles</a></li>' +
              '<li><a href="/presse/">Presse</a></li>' +
              '<li><a href="/club-influence/">Club Influence</a></li>' +
              '<li><a href="https://espace.flore-festival.fr/">Se connecter</a></li>' +
            '</ul>' +
          '</nav>' +
          '<div class="sf-col sf-col-contact">' +
            '<h4>Contact</h4>' +
            '<ul>' +
              '<li><a class="sf-mail" href="mailto:contact@flore-festival.fr"><span class="sf-mail-full">contact@flore-festival.fr</span><span class="sf-mail-short">Nous écrire</span></a></li>' +
              '<li><a href="https://www.instagram.com/flore.festival/" target="_blank" rel="noopener">Instagram</a></li>' +
              '<li>' + donBtnHtml + '</li>' +
            '</ul>' +
          '</div>' +
        '</div>' +
        '<div class="sf-bottom">' +
          '<p>© <span id="year">2026</span> FLORE Festival, une production MG Entertainment, association loi 1901</p>' +
          '<div class="sf-legal">' +
            '<button type="button" class="lgl-link" data-legal="mentions">Mentions légales</button>' +
            '<button type="button" class="lgl-link" data-legal="confidentialite">Confidentialité &amp; cookies</button>' +
            '<button type="button" class="lgl-link" data-legal="cgv">CGV</button>' +
          '</div>' +
          '<div class="sf-lang" aria-label="Langue du site">' +
            lang('/', 'FR', 'Français') + lang('/en/', 'EN', 'English') + lang('/italia/', 'IT', 'Italiano') + lang('/deutschland/', 'DE', 'Deutsch') + lang('/espana/', 'ES', 'Español') +
          '</div>' +
        '</div>' +
      '</div>' +
    '</footer>';

  var mount = document.getElementById('site-footer');
  if (mount) mount.outerHTML = footer;
  else document.body.insertAdjacentHTML('beforeend', footer);

  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  var form = document.getElementById('footerSignupForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      }).then(function (res) { return res.json(); }).then(function (data) {
        if (data.success) {
          form.hidden = true;
          document.getElementById('footerSignupSuccess').hidden = false;
        } else {
          btn.disabled = false;
        }
      }).catch(function () { btn.disabled = false; });
    });
  }
})();
