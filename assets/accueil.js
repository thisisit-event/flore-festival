/* FLORE, accueil. 1. La lampe s'allume sur Florette quand on arrive devant elle. 2. Un fauteuil passe au lime au bas de la page. 3. Le film s'ouvre d'un appui, avec le son : il est raconté en voix off. Si le navigateur refuse, il part sans le son.
   Sans ce script : la lampe est allumée, et le bouton « Voir le film » ouvre simplement la vidéo. */
(function () {
  var d = document, S = d.querySelector('.florette'), F = d.getElementById('film');
  if (S) {
    if (!('IntersectionObserver' in window)) S.classList.add('allume');
    else { var o = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { o.disconnect(); S.classList.add('allume'); } }, { threshold: .5 }); o.observe(S); }
  }
  // la dernière image de la page : un fauteuil de la vraie salle passe au lime quand on arrive devant
  var P = d.querySelector('.ta-place');
  if (P && 'IntersectionObserver' in window) {
    P.classList.add('js-oeil');
    var q = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { q.disconnect(); P.classList.add('vu'); } }, { threshold: .6 }); q.observe(P);
  }
  if (!F) return;
  var v = F.querySelector('video'), son = F.querySelector('[data-son]'), ouvreur, T = { on: son.textContent, off: son.getAttribute('data-couper') || 'Couper le son' };
  function bruit(oui) { v.muted = !oui; son.textContent = oui ? T.off : T.on; son.setAttribute('aria-pressed', oui ? 'true' : 'false'); }
  function fermer() { if (F.open) F.close(); }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-film]'); if (!b) return;
    ouvreur = b; F.classList.remove('fini'); bruit(true); v.currentTime = 0;
    if (F.showModal) { F.showModal(); d.documentElement.style.overflow = 'hidden'; } else { location.href = v.querySelector('source').src; return; }
    var p = v.play(); if (p && p.catch) p.catch(function () { bruit(false); var m = v.play(); if (m && m.catch) m.catch(function () { v.controls = true; }); });
  });
  son.addEventListener('click', function () { bruit(v.muted); if (v.ended) { F.classList.remove('fini'); v.currentTime = 0; } v.play(); });
  v.addEventListener('ended', function () { F.classList.add('fini'); });
  v.addEventListener('click', function () { if (v.paused) v.play(); else v.pause(); });
  F.addEventListener('click', function (e) { if (e.target === F || e.target.closest('[data-fermer]')) fermer(); });
  F.addEventListener('close', function () { v.pause(); d.documentElement.style.overflow = ''; if (ouvreur) ouvreur.focus({ preventScroll: true }); });
})();
