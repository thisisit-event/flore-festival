/* FLORE, fiches artistes : ce qui réagit aux clics. Les contenus sont déjà dans la page (scripts/artistes_statique.py). */
(function () {
  var d = document;
  // Spotify et YouTube ne se chargent qu'au clic : ils déposent leurs propres traceurs
  function lire(b) {
    var f = d.createElement('iframe'), son = !!b.closest('.lecteur-son');
    f.src = b.getAttribute('data-lecteur'); f.title = b.getAttribute('data-titre');
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture'; f.allowFullscreen = true;
    if (son) f.height = b.getAttribute('data-haut');
    (son ? b.parentNode : b).replaceWith(son ? (function () { var w = d.createElement('div'); w.className = 'lecteur-son'; w.appendChild(f); return w; })() : f);
    f.focus();
  }
  d.addEventListener('click', function (e) {
    var t = e.target, b = t.closest('[data-lecteur]');
    if (b) { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); lire(b); return; }
    var p = t.closest('.art-partager');
    if (!p) return;
    var u = d.querySelector('link[rel=canonical]').href, m = p.querySelector('span');
    if (navigator.share) navigator.share({ title: d.title, url: u }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { m.textContent = 'Lien copié'; setTimeout(function () { m.textContent = 'Partager'; }, 2400); });
  });
  var plus = d.querySelector('.bio-more');
  if (plus) plus.addEventListener('toggle', function () { plus.querySelector('summary span').textContent = plus.open ? 'Voir moins' : 'Voir plus'; });
  // sous le premier écran, une image n'est demandée qu'à l'approche
  function poser(i) { ['sizes', 'srcset', 'src'].forEach(function (k) { var v = i.getAttribute('data-' + k); if (v) { i.setAttribute(k, v); i.removeAttribute('data-' + k); } }); }
  var tard = [].slice.call(d.querySelectorAll('img[data-src]'));
  if (!('IntersectionObserver' in window)) tard.forEach(poser);
  else { var o = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { o.unobserve(x.target); poser(x.target); } }); }, { rootMargin: innerWidth > 900 ? '1600px 0px' : '420px 0px' }); tard.forEach(function (i) { o.observe(i); }); }
  // menu : papier dès que la page descend
  var nav = d.getElementById('nav'), f = function () { if (nav) nav.classList.toggle('scrolled', window.scrollY > 30); };
  f(); window.addEventListener('scroll', f, { passive: true });
})();
