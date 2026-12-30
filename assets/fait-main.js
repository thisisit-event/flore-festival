/* FLORE, « fait main » : petit script commun. Tout arrive après le texte et les boutons, rien n'est indispensable à la page.
   1. La marguerite articulée du premier écran, la seule du site : <span class="dan" data-fleur="duo"></span>
   2. Un seul bouton lime à la fois : quand « Réserver ma place » est à l'écran, le billet du menu passe en papier et le bouton flottant s'efface.
   3. Ce qui bouge s'arrête quand on ne le voit plus. */
(function () {
  var d = document, b = d.body;
  if (!b || !b.classList.contains('fm')) return;
  var FLEURS = {"duo":{"h":4.4,"j":[[2.038,4.34],[1.453,3.53],[1.23,2.72],[1.703,1.91],[1.732,1.1]],"t":["pizza-tige",1.096,1.009,1.017,3.387,234,779],"e":["pizza-tete",0.75,0.04,1.939,1.609,446,370],"b":[["pizza-bras-pizza",1.511,0.836,2.139,1.548,492,356,1.52,2.34,1],["duo-bras-micro",-0.086,1.126,1.436,1.492,337,350,1.34,2.58,1],["pizza-feuille",1.893,3.51,0.67,0.509,154,117,1.9,3.96,0]]}};
  var calme = window.matchMedia('(prefers-reduced-motion:reduce)').matches, petit = window.matchMedia('(max-width:900px)').matches, em = function (v) { return (Math.round(v * 1000) / 1000) + 'em'; };
  function image(m, c, st) {
    return '<img class="' + c + '" src="/assets/fait-main/danseuses/' + m[0] + (petit ? '-s' : '') + '.webp" alt="" width="' + m[5] + '" height="' + m[6] + '" decoding="async" fetchpriority="low" style="left:' + em(m[1]) + ';top:' + em(m[2]) + ';width:' + em(m[3]) + ';' + st + '">';
  }
  /* quatre segments de tige emboîtés : chacun plie un peu, avec un temps de retard sur celui du dessous */
  function fleur(R) {
    var J = R.j, T = R.t, E = R.e, bras = ['', '', '', ''];
    R.b.forEach(function (q) {
      var k = 0; while (k < 3 && q[8] < J[k + 1][1]) k++;
      bras[k] += image(q, 'br' + (q[9] ? ' tient' : ''), 'transform-origin:' + ((q[7] - q[1]) / q[3] * 100).toFixed(1) + '% ' + ((q[8] - q[2]) / q[4] * 100).toFixed(1) + '%');
    });
    function seg(k) {
      var haut = k < 3 ? J[k + 1][1] : 0, bas = k ? J[k][1] : R.h + .3;
      var cl = 'clip-path:inset(' + Math.max(0, (haut - .02 - T[2]) / T[4] * 100).toFixed(2) + '% -20% ' + Math.max(0, (1 - (bas + .02 - T[2]) / T[4]) * 100).toFixed(2) + '% -20%)';
      return '<span class="sg s' + k + '" style="transform-origin:' + em(J[k][0]) + ' ' + em(J[k][1]) + '">' + image(T, 'ti', cl) + (k < 3 ? seg(k + 1) : image(E, 'te', 'transform-origin:' + ((1.7 - E[1]) / E[3] * 100).toFixed(1) + '% ' + ((1.02 - E[2]) / E[4] * 100).toFixed(1) + '%')) + bras[k] + '</span>';
    }
    return seg(0);
  }
  function planter(el) {
    var n0 = el.getAttribute('data-fleur'), R = FLEURS[n0]; if (!R || el.pret) return; el.pret = 1;
    if (!el.querySelector('.fixe')) el.innerHTML = '<img class="fixe" src="/assets/fait-main/fleurs/' + n0 + '-s.webp" alt="">';
    if (calme) return;
    el.style.height = em(R.h); el.insertAdjacentHTML('beforeend', fleur(R));
    var im = [].slice.call(el.querySelectorAll('.s0 img')), n = im.length, ok = function () { if (--n <= 0) el.classList.add('la'); };
    im.forEach(function (i) { if (i.complete && i.naturalWidth) ok(); else { i.onload = ok; } }); /* une pièce manque : la fleur fixe reste */
  }
  function demarrer() {
    var F = [].slice.call(d.querySelectorAll('.dan[data-fleur]')), vues = [].slice.call(d.querySelectorAll('.foule,.bouge,.hero'));
    if (!('IntersectionObserver' in window)) { F.forEach(planter); [].forEach.call(d.querySelectorAll('.paresse'), function (q) { q.classList.add('pres'); }); return; }
    /* une fleur pas encore montée n'a pas de hauteur : posée au ras du bord, elle passerait pour cachée. On surveille le cadre qui la porte. */
    var cadre = function (f) { while (!f.offsetHeight && f.getClientRects().length && f.parentElement) f = f.parentElement; return f; }, C = F.map(cadre);
    var o = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { o.unobserve(e.target); F.forEach(function (f, i) { if (C[i] == e.target) planter(f); }); } }); }, { rootMargin: '400px' });
    C.forEach(function (c) { o.observe(c); });
    var v = new IntersectionObserver(function (l) { l.forEach(function (e) { e.target.classList.toggle('dort', !e.isIntersecting); }); });
    vues.forEach(function (f) { v.observe(f); });
    var pr = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { pr.unobserve(e.target); e.target.classList.add('pres'); } }); }, { rootMargin: '900px' });
    [].forEach.call(d.querySelectorAll('.paresse'), function (q) { pr.observe(q); });
    var vus = [], a = new IntersectionObserver(function (l) {
      l.forEach(function (e) { var i = vus.indexOf(e.target); if (e.isIntersecting && i < 0) vus.push(e.target); if (!e.isIntersecting && i > -1) vus.splice(i, 1); });
      b.classList.toggle('achat-visible', vus.length > 0);
    }, { threshold: .6 });
    /* sur le pied de page, le bouton flottant s'efface : il couvrait l'adresse e-mail et « S'inscrire » */
    var pied = d.querySelector('.sf'); if (pied) new IntersectionObserver(function (l) { b.classList.toggle('pied-visible', l[l.length - 1].isIntersecting); }, { rootMargin: '0px 0px -30% 0px' }).observe(pied);
    [].forEach.call(d.querySelectorAll('.btn-sun[data-open-drawer],a.btn-sun[href$="#billetterie"],.gb-souche,.fl-dit [data-film]'), function (q) { if (!q.closest('.nav,.lite-nav,.mobile-menu,.ticket-drawer')) a.observe(q); });
  }
  /* après la première image à l'écran */
  var go = function () { requestAnimationFrame(function () { setTimeout(demarrer, 60); }); };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', go); else go();
  window.addEventListener('load', function () { setTimeout(function () { d.documentElement.classList.add('fm-pret'); }, 1200); });
})();
