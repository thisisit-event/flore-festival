// Le Guide FLORE (13/12/2026) : filtres, recherche (nom, ville, produit), carte avec le logo de chaque adresse,
// « Autour de moi », bascule liste / carte sur téléphone. La liste est déjà dans le HTML (lisible par Google) :
// ce script ne fait que filtrer. La carte est un plus : si elle ne charge pas, la liste fonctionne.
(function () {
  'use strict';
  var el = document.getElementById('gd-data'); if (!el) return;
  var D = []; try { D = JSON.parse(el.textContent); } catch (e) { return; }
  var parSlug = {}; D.forEach(function (x) { parSlug[x.slug] = x; });
  var lis = Array.prototype.slice.call(document.querySelectorAll('.gd-c'));
  var q = document.getElementById('gd-q'), compte = document.getElementById('gd-compte'), aucun = document.getElementById('gd-aucun');
  var etat = { famille: '', sg: false, sl: false, vegan: false, texte: '' }, map = null, pins = {}, moi = null;

  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function passe(x) {
    if (etat.famille && x.famille !== etat.famille) return false;
    if (etat.sg && x.sg !== 'tout') return false;
    if (etat.sl && x.sl !== 'tout') return false;
    if (etat.vegan && x.vegan !== 'tout') return false;
    if (etat.texte) {
      var t = norm(etat.texte), foin = norm([x.nom, x.ville, x.activite, x.adresse].concat(x.produits || []).join(' '));
      if (foin.indexOf(t) < 0) return false;
    }
    return true;
  }
  function distance(a, b) {
    var R = 6371, r = function (d) { return d * Math.PI / 180; }, dl = r(b.lat - a.lat), dg = r(b.lng - a.lng);
    var k = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dg / 2) * Math.sin(dg / 2);
    return R * 2 * Math.atan2(Math.sqrt(k), Math.sqrt(1 - k));
  }
  function appliquer() {
    var n = 0, visibles = [];
    lis.forEach(function (li) { var x = parSlug[li.dataset.slug], ok = x && passe(x); li.hidden = !ok; if (ok) { n++; visibles.push(x); } });
    if (moi) {
      var ul = document.getElementById('gd-liste');
      lis.slice().sort(function (a, b) {
        var A = parSlug[a.dataset.slug], B = parSlug[b.dataset.slug];
        var da = A && A.lat != null ? distance(moi, A) : 1e9, db = B && B.lat != null ? distance(moi, B) : 1e9; return da - db;
      }).forEach(function (li) { ul.appendChild(li); });
    }
    compte.textContent = n + ' adresse' + (n > 1 ? 's' : '');
    aucun.hidden = n > 0;
    if (map) {
      Object.keys(pins).forEach(function (s) { var on = visibles.indexOf(parSlug[s]) >= 0; if (on && !map.hasLayer(pins[s])) pins[s].addTo(map); if (!on && map.hasLayer(pins[s])) map.removeLayer(pins[s]); });
    }
  }
  document.addEventListener('click', function (ev) {
    var f = ev.target.closest('.gd-f');
    if (f) { document.querySelectorAll('.gd-f').forEach(function (b) { b.classList.toggle('on', b === f); }); etat.famille = f.dataset.famille; appliquer(); return; }
    var t = ev.target.closest('.gd-t');
    if (t) { var k = t.dataset.filtre; etat[k] = !etat[k]; t.setAttribute('aria-pressed', String(etat[k])); appliquer(); return; }
    if (ev.target.closest('#gd-bascule')) {
      var b = document.getElementById('gd-bascule'), on = document.body.classList.toggle('voir-carte');
      b.textContent = on ? 'Voir la liste' : 'Voir la carte';
      window.scrollTo(0, 0);
      if (on) { var fl = document.querySelector('.gd-filtres'); if (fl) document.body.style.setProperty('--gd-haut', Math.round(fl.getBoundingClientRect().bottom) + 'px'); }
      if (on && map) setTimeout(function () { map.invalidateSize(); cadrer(); }, 60);
      return;
    }
    if (ev.target.closest('#gd-autour')) {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(function (p) {
        moi = { lat: p.coords.latitude, lng: p.coords.longitude }; appliquer();
        if (map) map.setView([moi.lat, moi.lng], 11);
      });
    }
  });
  if (q) q.addEventListener('input', function () { etat.texte = q.value.trim(); appliquer(); });

  // ---- Carte
  function cadrer() {
    var pts = D.filter(function (x) { return x.lat != null && passe(x); }).map(function (x) { return [x.lat, x.lng]; });
    if (pts.length === 1) map.setView(pts[0], 13); else if (pts.length) map.fitBounds(pts, { padding: [50, 50], maxZoom: 13 });
  }
  try {
    if (!window.L) throw new Error('Leaflet absent');
    map = L.map('gd-carte', { scrollWheelZoom: false, zoomControl: true }).setView([46.6, 2.4], 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
    D.forEach(function (x) {
      if (x.lat == null || x.lng == null) return;
      var style = x.logo ? ' style="background-image:url(\'' + x.logo + '\')"' : (x.couleur ? ' style="background-color:' + x.couleur + '"' : '');
      var icone = L.divIcon({ className: '', html: '<span class="gd-pin" data-slug="' + x.slug + '"' + style + '>' + (x.logo ? '' : String(x.nom).charAt(0).toUpperCase()) + '</span>', iconSize: [46, 46], iconAnchor: [23, 23], popupAnchor: [0, -24] });
      var m = L.marker([x.lat, x.lng], { icon: icone, title: x.nom }).addTo(map);
      var e = document.createElement('div'); e.className = 'gd-pop';
      e.innerHTML = '<b></b><span></span><a>Voir la fiche →</a>';
      e.querySelector('b').textContent = x.nom; e.querySelector('span').textContent = [x.activite, x.ville].filter(Boolean).join(' · ');
      e.querySelector('a').href = x.fiche;
      m.bindPopup(e);
      m.on('click', function () { lis.forEach(function (li) { li.classList.toggle('actif', li.dataset.slug === x.slug); }); });
      pins[x.slug] = m;
    });
    cadrer();
    lis.forEach(function (li) {
      li.addEventListener('mouseenter', function () { var m = pins[li.dataset.slug]; if (m && map.hasLayer(m)) m.openPopup(); });
    });
  } catch (err) { map = null; var z = document.querySelector('.gd-carte-z'); if (z) z.style.display = 'none'; }
})();
