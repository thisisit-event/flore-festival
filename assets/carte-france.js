/* La carte s'ouvre sur la France entière, pour se situer, puis descend une seule fois vers Bourg-en-Bresse.
   Si le visiteur touche la carte, ou s'il a demandé moins d'animations, rien ne bouge tout seul. */
window.franceDabord = function (carte, repere, centre, zoom) {
  var calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, touche = false, boite = carte.getContainer();
  // zoom au plus juste : sur téléphone aussi, la France tient entière dans le cadre
  var pas = carte.options.zoomSnap; carte.options.zoomSnap = 0;
  carte.fitBounds([[42.2, -4.9], [51.2, 8.4]], { animate: false });
  carte.options.zoomSnap = pas;
  repere.bindTooltip('<b>FLORE</b> Bourg-en-Bresse', { permanent: true, direction: 'top', offset: [0, -10], className: 'carte-flore' }).openTooltip();
  ['mousedown', 'touchstart', 'keydown', 'wheel'].forEach(function (n) { boite.addEventListener(n, function () { touche = true; }, { once: true, passive: true }); });
  if (calme || !('IntersectionObserver' in window)) return;
  var o = new IntersectionObserver(function (l) {
    if (l[0].intersectionRatio < .6) return; o.disconnect();
    setTimeout(function () {
      if (touche) return;
      carte.flyTo(centre, zoom, { duration: 2.6, easeLinearity: .3 });
      carte.once('moveend', function () { repere.unbindTooltip(); repere.openPopup(); });
    }, 1900);
  }, { threshold: [.6] });
  o.observe(boite);
};
