/* Le plan du festival : un seul moteur pour /programme/ (la feuille « Le plan ») et /plan-interactif/.
   On touche un lieu : la salle s'éteint, ce lieu s'allume, le plan se cadre dessus, sa fiche monte. Un doigt glisse, deux doigts agrandissent.
   Le bleu est celui de l'affiche, #0C5D8E, mesuré grain compris : le grain éclaircit un peu, l'aplat dessous est donc #085B8D.
   Le dessin est /assets/plan/plan-public.svg, fabriqué par construire_plan.py à partir du plan technique.
   Tout est ici, style compris : le programme garde ce fichier et le dessin pour les montrer sans réseau (sw.js lit la ligne PLAN_SRC). */
(function(){
  'use strict';
  var PLAN_SRC = '/assets/plan/plan-public.svg?v=20261226c';
  var D = document, W = window, NS = 'http://www.w3.org/2000/svg';
  var CALME = W.matchMedia('(prefers-reduced-motion: reduce)'), GRAND = W.matchMedia('(min-width:900px)');
  function lie(s){ return esc(s).replace(/Halls? (?=[AB])/g, function(m){ return m.trim() + '\u00a0'; }); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }

  /* ---------- les lieux : textes déjà publics, noms officiels ---------- */
  var LIEUX = {
    'scene':{ nom:'La Scène Schär', ou:'Hall A', txt:'Des concerts live toute la journée. La fosse pour danser, les gradins pour s’asseoir.', vue:'concerts', mot:'Choisir mes concerts',
      photos:[['estl','ESTL'],['kristina-moe-hals','Kristina Moe Hals'],['rayann','RAYANN'],['margo','MARGO'],['lily','Lily']] },
    'jardin':{ nom:'Le Jardin des Saveurs', ou:'Hall A', txt:'Le food court. Tout y est sans gluten et sans lactose, vérifié par FLORE avant le festival.', vue:'jardin', garde:'jardin' },
    'boutique':{ nom:'La Boutique', ou:'Hall B', txt:'Les exposants et leurs produits à emporter. Tout est sans gluten, le lactose seulement en produit emballé.', vue:'boutique', garde:'boutique' },
    'causeries':{ nom:'Les Causeries de Flore', ou:'Auditorium', txt:'Rencontres et échanges autour de la santé et du mieux-vivre. On y accède par le Hall B.', vue:'causeries', garde:'causeries', photo:['/programme/img/auditorium.webp','L’auditorium d’Ainterexpo'] },
    'bien-etre':{ nom:'Le Cocon Flore', ou:'Hall B', txt:'Une pause au calme, au fond du Hall B. Le programme sera dévoilé bientôt.', vue:'pause', garde:'bien-etre' },
    'enfants':{ nom:'L’espace enfants', ou:'Hall B', txt:'Un espace pour les plus petits, au fond du Hall B.', vue:'famille', garde:'enfants' },
    'bars':{ nom:'Les bars', ou:'Halls A et B', txt:'Un bar dans chaque hall. Là aussi, tout est sans gluten et sans lactose.', vue:'jardin', bloc:'bars', garde:'bars', zones:['bar-a','bar-b'] },
    'bar-a':{ nom:'Le bar du Hall A', ou:'Hall A', txt:'À côté du Jardin des Saveurs. Là aussi, tout est sans gluten et sans lactose.', vue:'jardin', bloc:'bars', garde:'bars' },
    'bar-b':{ nom:'Le bar du Hall B', ou:'Hall B', txt:'Avec des tables et des bancs autour. Là aussi, tout est sans gluten et sans lactose.', vue:'jardin', bloc:'bars', garde:'bars' },
    'schar':{ nom:'Schär Festival Expérience', ou:'Hall B', txt:'L’espace de Schär, partenaire majeur de FLORE.' },
    'gradins':{ nom:'Les gradins', ou:'Hall A', txt:'Des places assises face à la scène.', vue:'concerts', mot:'Choisir mes concerts' },
    'entree':{ nom:'L’entrée', ou:'Entrée 2', txt:'Entre le Hall A et le Hall B : contrôle des billets. La sortie est juste à côté.' },
    'accueil':{ nom:'L’accueil', ou:'Entre les halls', txt:'Les infos et les réponses à tes questions, juste après l’entrée.' },
    'toilettes':{ nom:'Les toilettes', ou:'Entre les halls', txt:'Dans le hall d’accueil, entre le Hall A et le Hall B.' },
    'secours':{ nom:'Les premiers secours', ou:'Hall B', txt:'Au fond du Hall B. En cas de besoin, l’équipe FLORE t’oriente.' },
    'services':{ nom:'Accueil et services', ou:'Entre les halls', txt:'L’accueil et les toilettes, juste après l’entrée.', zones:['accueil','toilettes','entree'] }
  };
  /* anciens identifiants (liens, QR codes, programme) : chacun ouvre le lieu où il se trouve */
  var ALIAS = { 'bar-a,bar-b':'bars', 'bar':'bars', 'accueil,toilettes,entree,sortie':'services', 'bienetre':'bien-etre', 'cocon':'bien-etre', 'cocon-flore':'bien-etre', 'espace-bien-etre':'bien-etre', 'repas':'jardin', 'guinguette':'bar-b', 'guinguette1':'bar-b', 'guinguette2':'bar-b', 'sortie':'entree', 'wc':'toilettes', 'partenaire':'schar', 'partenaires':'schar', 'flore':'boutique', 'auditorium':'causeries' };
  var LISTE = ['scene','jardin','boutique','causeries','bien-etre','enfants','bars','schar'], SERVICES = [['entree','Entrée'],['accueil','Accueil'],['toilettes','Toilettes'],['secours','Secours']];
  function lieu(id){ id = String(id || '').trim().toLowerCase(); id = ALIAS[id] || id; return Object.prototype.hasOwnProperty.call(LIEUX, id) ? id : null; }
  function zonesDe(id){ return LIEUX[id].zones || [id]; }

  /* ---------- le style ---------- */
  var CROIX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4.8c5 4.600 10 9.500 15.200 14.700M19.400 4.500C14.300 9.300 9.300 14.300 4.700 19.600"/></svg>';
  var COEUR = '<svg class="plf-c" viewBox="0 0 48 46" aria-hidden="true"><path d="M24 42C13 34 5 26 4.500 16.500 4 9 9 4.500 14.500 4.600c4.600.1 7.600 2.700 9.600 6.200C26.400 7 30 4 34.600 4.200 40.400 4.500 44.200 9.200 43.600 16 42.800 25.700 34.600 34.500 24 42z"/></svg>';
  var CSS = [
    '.plf-vue{position:relative;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;cursor:grab;isolation:isolate}',
    '.plf-vue.tire{cursor:grabbing}.plf-vue.dort{touch-action:pan-y}',
    '.plf-vue:focus{outline:0}.plf-vue:focus-visible{outline:3px solid #fff;outline-offset:-5px}',
    '.plf-svg{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '.plf-svg text{pointer-events:none}.plf-svg .pf-titre{--p:var(--police-titre);font-weight:400}.plf-svg .pf-inter{--p:var(--police-texte);font-weight:700}',
    '.plf-svg .pf-grain{pointer-events:none}',
    '.plf-svg .pf-z{cursor:pointer;outline:0}',
    /* comme dans la salle : les lumières baissent (4 images), puis une seule s\'allume (3 images). Douze images par seconde, comme le teaser */
    '.plf-salle{transition:opacity .33s steps(4)}.choisi .plf-salle{opacity:.27}',
    '.plf-lum{pointer-events:none;animation:plf-allume .25s steps(3) .17s backwards}@keyframes plf-allume{from{opacity:0}}.plf-lum .dedans{opacity:.36}',
    '.plf-foc{pointer-events:none;fill:none;stroke:#fff;stroke-width:4px;vector-effect:non-scaling-stroke;stroke-linejoin:round}.plf-foc.nuit{stroke:#0E1E3D;stroke-width:8px}',
    '.plf-svg .pf-coeur{display:none;pointer-events:none}.plf-svg .aime .pf-coeur{display:block}',
    '.plf-svg .plf-ici{pointer-events:none}.plf-svg .plf-ici .onde{transform-box:fill-box;transform-origin:center;animation:plf-onde 1.2s steps(6) 3}@keyframes plf-onde{50%{transform:scale(1.35);opacity:.15}}',
    '.plf-attente{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 40px;text-align:center;color:#fff}.plf-attente[hidden]{display:none}',
    /* les commandes : au téléphone, seulement « Tout voir », quand on s\'est approché */
    '.plf-cmd{position:absolute;z-index:3;right:12px;top:12px;display:flex;gap:8px;pointer-events:none}.plf-cmd button{pointer-events:auto}',
    '.plf-cmd button{height:44px;min-width:44px;padding:2px 14px 0;border:0;border-radius:var(--bord,3px);background:#F8F8F3;color:#15395B;--p:var(--police-titre);font-size:15px;line-height:1;font-weight:400;cursor:pointer;display:flex;align-items:center;justify-content:center}',
    '.plf-cmd .pm{display:none;padding:0}.plf-cmd svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:3.2;stroke-linecap:round}',
    '.plf-cmd .tout{opacity:0;visibility:hidden;transition:opacity .2s,visibility 0s .2s}.plf-vue.pres:not(.plf-la) .plf-cmd .tout{opacity:1;visibility:visible;transition-delay:0s}',
    '.plf-cmd button:focus-visible{outline:3px solid #0E1E3D;outline-offset:-5px}',
    '@media(min-width:900px) and (pointer:fine){.plf-cmd{top:auto;bottom:14px}.plf-cmd .pm{display:flex}}',
    /* la fiche : la couleur du lieu, puis le papier */
    '.plf-fiche{box-sizing:border-box;background:#F8F8F3 var(--grain-doux,none);color:#15395B;transform:translateY(105%);visibility:hidden;transition:transform .34s cubic-bezier(.22,.8,.24,1),visibility 0s .34s;overflow:hidden auto;overscroll-behavior:contain}',
    '.plf-fiche.ouverte{transform:none;visibility:visible;transition:transform .34s cubic-bezier(.22,.8,.24,1)}',
    '.plf-fiche .plf-t{position:relative;display:flex;align-items:center;gap:12px;min-height:58px;padding:10px 60px 8px 24px;background:var(--grain,none),var(--c);color:var(--on);touch-action:none}',
    '.plf-fiche .plf-t h2,.plf-fiche .plf-t h3{flex:1;min-width:0;margin:0;color:inherit;--p:var(--police-titre);font-weight:400;font-size:26px;line-height:.98;letter-spacing:0;text-wrap:balance}',
    '.plf-fiche .plf-t h2:focus,.plf-fiche .plf-t h3:focus{outline:0}',
    '.plf-fiche .plf-x{position:absolute;right:6px;top:50%;width:48px;height:48px;margin-top:-24px;padding:0;border:0;background:none;color:inherit;display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.plf-fiche .plf-x svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round}',
    '.plf-fiche .plf-p{display:flex;gap:3px;height:132px;margin:0;background:#F8F8F3}',
    '@media(max-height:760px) and (max-width:899px){.plf-fiche .plf-p{height:100px}}',
    '.plf-fiche .plf-p img{flex:1 1 0;min-width:0;width:0;height:100%;object-fit:cover;object-position:50% 18%;display:block}.plf-fiche .plf-p.une img{object-position:50% 60%}',
    '.plf-fiche .plf-b{padding:14px 24px 18px}',
    '.plf-fiche .plf-ou{margin:0;--p:var(--police-texte);font-weight:700;font-size:15px;line-height:1.3}',
    '.plf-fiche .plf-b p+p{margin-top:3px}.plf-fiche .plf-d{margin:0;font-size:17px;line-height:1.35;text-wrap:pretty}',
    '.plf-fiche .plf-a{display:flex;flex-wrap:wrap;align-items:center;gap:4px 18px;margin-top:12px}',
    '.plf-fiche .plf-g{display:inline-flex;align-items:center;gap:9px;min-height:48px;padding:3px 13px 0;border:2px solid #15395B;border-radius:2px;background:none;color:#15395B;--p:var(--police-titre);font-weight:400;font-size:15px;line-height:1.05;cursor:pointer}',
    '.plf-fiche .plf-g .plf-c{width:23px;height:22px;flex:none;margin-top:-3px;fill:none;stroke:currentColor;stroke-width:4;stroke-linejoin:round}',
    '.plf-fiche .plf-g[aria-pressed=true]{background:#15395B;color:#fff}.plf-fiche .plf-g[aria-pressed=true] .plf-c{fill:currentColor}',
    '.plf-fiche .plf-v{display:inline-flex;align-items:center;min-height:48px;padding-top:3px;color:#15395B;--p:var(--police-titre);font-weight:400;font-size:15px;line-height:1.15;text-decoration:none}.plf-fiche .plf-v span{border-bottom:2px solid currentColor}',
    '.plf-fiche :focus-visible{outline:3px solid currentColor;outline-offset:-4px}',
    /* la liste des lieux : les noms du plan, en toutes lettres */
    '.plf-liste{color:inherit}.plf-liste .plf-ls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px}',
    '.plf-liste button{display:flex;align-items:center;gap:11px;width:100%;min-height:46px;margin:0;padding:3px 0 0;border:0;background:none;color:inherit;text-align:left;cursor:pointer;--p:var(--police-titre);font-weight:400;font-size:15px;line-height:1;text-wrap:balance}',
    '.plf-liste button i{flex:none;width:17px;height:22px;margin-top:-3px;background:var(--c);border-radius:2px 3px 2px 3px/3px 2px 3px 2px}',
    '.plf-liste button .plf-c{flex:none;width:17px;height:16px;margin:-3px 0 0 -3px;fill:currentColor;display:none}.plf-liste button.aime .plf-c{display:block}',
    '.plf-liste button.on span{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px}',
    '.plf-liste .plf-sv{display:flex;flex-wrap:wrap;gap:0 18px;margin-top:2px}',
    '.plf-liste .plf-sv button{width:auto;min-height:44px;padding:0;--p:var(--police-texte);font-weight:700;font-size:15px;line-height:1.2;text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:4px}',
    '.plf-liste :focus-visible{outline:3px solid currentColor;outline-offset:-2px}',
    '@media(prefers-reduced-motion:reduce){.plf-fiche,.plf-fiche.ouverte,.plf-salle,.plf-cmd .tout{transition:none!important}.plf-svg .plf-ici .onde,.plf-lum{animation:none}}'
  ].join('\n');
  function habiller(plus){ if(D.getElementById('plf-style')) return; var s = D.createElement('style'); s.id = 'plf-style'; s.textContent = CSS + (plus || ''); D.head.appendChild(s); }

  /* =====================================================================
     Le moteur. o : { vue, fiche, liste, titre (« h2 » ou « h3 »), programme (true dans /programme/), glisse (true : la page défile quand on n'est pas zoomé),
     molette (« toujours » ou « ctrl »), reserve() : hauteur de plan cachée par la fiche,
     avant(id) et ferme() : la page fait de la place, change(id) : l'adresse suit }
     ===================================================================== */
  function Plan(o){
    var vue = o.vue, fiche = o.fiche, liste = o.liste, svg = null, cam = null, salle = null, lum = null, grains = [], B = null, zones = {}, charge = null, choisi = null, dernier = null;
    var M = { s:1, tx:0, ty:0, fit:1, libre:false, dim:'' };
    vue.classList.add('plf-vue'); vue.classList.toggle('dort', !!o.glisse);
    fiche.classList.add('plf-fiche'); fiche.setAttribute('aria-live', 'polite'); fiche.inert = true; liste.classList.add('plf-liste');
    var att = D.createElement('p'); att.className = 'plf-attente'; att.textContent = 'Le plan se déplie…'; vue.appendChild(att);
    var cmd = D.createElement('div'); cmd.className = 'plf-cmd';
    cmd.innerHTML = '<button type="button" class="tout" data-cmd="tout">Tout voir</button><button type="button" class="pm" data-cmd="plus" aria-label="Agrandir le plan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.500v15M4.500 12h15"/></svg></button><button type="button" class="pm" data-cmd="moins" aria-label="Réduire le plan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 12h15"/></svg></button>';
    vue.appendChild(cmd);

    function preparer(){
      return charge || (charge = fetch(PLAN_SRC).then(function(r){ if(!r.ok) throw 0; return r.text(); }).then(function(t){
        var b = D.createElement('div'); b.innerHTML = t; svg = b.querySelector('svg'); B = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
        svg.removeAttribute('viewBox'); svg.setAttribute('class', 'plf-svg'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Plan du festival'); var ti = svg.querySelector('title'); if(ti) ti.remove();
        cam = D.createElementNS(NS, 'g'); salle = D.createElementNS(NS, 'g'); salle.setAttribute('class', 'plf-salle'); [].slice.call(svg.childNodes).forEach(function(n){ if(n.nodeName !== 'defs') salle.appendChild(n); }); cam.appendChild(salle); svg.appendChild(cam); grains = [].slice.call(svg.querySelectorAll('pattern'));
        [].forEach.call(svg.querySelectorAll('.pf-z'), function(g){ zones[g.getAttribute('data-zone')] = g; g.setAttribute('aria-pressed', false); });
        vue.insertBefore(svg, vue.firstChild); att.hidden = true; lister(); aimer(); entier(0); return true;
      }).catch(function(){ charge = null; att.hidden = false; att.textContent = 'Le plan n’a pas pu se charger. Vérifie ta connexion.'; return false; }));
    }

    /* --- la caméra : s pixels par mètre --- */
    var raf = 0, vol = 0;
    function poser(){
      raf = 0; if(!cam) return;
      cam.setAttribute('transform', 'translate(' + M.tx.toFixed(2) + ' ' + M.ty.toFixed(2) + ') scale(' + M.s.toFixed(4) + ')');
      /* le grain est celui du papier, pas du dessin : il reste posé sur le cadre, à 240 px comme partout sur le site, quel que soit le zoom */
      var g = 'scale(' + (1 / M.s).toFixed(6) + ') translate(' + (-M.tx).toFixed(2) + ' ' + (-M.ty).toFixed(2) + ')'; grains.forEach(function(n){ n.setAttribute('patternTransform', g); });
      var pres = M.s > M.fit * 1.06; vue.classList.toggle('pres', pres); if(o.glisse) vue.classList.toggle('dort', !pres);
    }
    function demander(){ if(!raf) raf = W.requestAnimationFrame(poser); }
    function taille(){ return { w:vue.clientWidth, h:vue.clientHeight }; }
    function cadre(){
      var v = taille(); if(!B || !v.w || !v.h) return null; M.dim = v.w + 'x' + v.h; var s = Math.min(v.w / B[2], v.h / B[3]);
      return { s:s, tx:(v.w - B[2] * s) / 2 - B[0] * s, ty:(v.h - B[3] * s) / 2 - B[1] * s };
    }
    function borner(t, bas){
      var v = taille(), s = Math.min(Math.max(t.s, M.fit), M.fit * 5), h = v.h - (bas || 0), r = s / t.s, tx = v.w / 2 - (v.w / 2 - t.tx) * r, ty = v.h / 2 - (v.h / 2 - t.ty) * r;
      function un(p, a, l, d){ var m = d * .3, g = -a * s, dr = d - (a + l) * s; return l * s <= d ? (g + dr) / 2 : Math.min(g + m, Math.max(dr - m, p)); }
      return { s:s, tx:un(tx, B[0], B[2], v.w), ty:un(ty, B[1], B[3], h) };
    }
    function aller(t, duree){
      W.cancelAnimationFrame(vol); if(!t) return;
      if(CALME.matches || !duree){ M.s = t.s; M.tx = t.tx; M.ty = t.ty; poser(); return; }
      /* on interpole le centre et l'échelle : le trajet est droit, sans détour */
      var v = taille(), a = { s:M.s, x:(v.w / 2 - M.tx) / M.s, y:(v.h / 2 - M.ty) / M.s }, z = { s:t.s, x:(v.w / 2 - t.tx) / t.s, y:(v.h / 2 - t.ty) / t.s }, t0 = performance.now(), k = Math.log(z.s / a.s);
      (function pas(n){
        var p = Math.min(1, Math.max(0, (n - t0) / duree)), e = 1 - Math.pow(1 - p, 3.4), s = a.s * Math.exp(k * e), q = Math.abs(k) < .01 ? e : (1 / a.s - 1 / s) / (1 / a.s - 1 / z.s);
        M.s = s; M.tx = v.w / 2 - (a.x + (z.x - a.x) * q) * s; M.ty = v.h / 2 - (a.y + (z.y - a.y) * q) * s; poser();
        if(p < 1) vol = W.requestAnimationFrame(pas);
      })(t0);
    }
    function entier(duree){ var f = cadre(); if(!f) return; M.fit = f.s; M.libre = false; aller(f, duree); }
    function zoomer(x, y, f, duree){ var s = Math.min(Math.max(M.s * f, M.fit), M.fit * 5), r = s / M.s; M.libre = true; aller(borner({ s:s, tx:x - (x - M.tx) * r, ty:y - (y - M.ty) * r }), duree); }
    function cadrer(ids, duree){
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, v = taille(), bas = o.reserve ? Math.max(0, Math.min(v.h * .7, o.reserve())) : 0, f = cadre(); if(!f) return; M.fit = f.s;
      ids.forEach(function(i){ var g = zones[i]; if(!g) return; var b = g.getBBox(); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); });
      var h = v.h - bas, s = Math.min((v.w - 36) / (x1 - x0), (h - 36) / (y1 - y0));
      s = Math.min(Math.max(s, bas ? M.fit * .82 : M.fit), M.fit * (GRAND.matches ? 1.7 : 2.1)); M.libre = true;
      var t = { s:s, tx:v.w / 2 - (x0 + x1) / 2 * s, ty:h / 2 - (y0 + y1) / 2 * s };
      aller(s < M.fit ? t : borner(t, bas), duree);
    }

    /* --- la lumière : le lieu choisi est recopié, en pleine couleur, au-dessus du plan qui baisse --- */
    var DEDANS = { 'boutique':['schar', 'bar-b'], 'accueil':['entree'] };
    function allumer(ids){
      if(lum) lum.remove(); lum = null; for(var k in zones) zones[k].setAttribute('aria-pressed', ids.indexOf(k) > -1); if(!ids.length) return;
      lum = D.createElementNS(NS, 'g'); lum.setAttribute('class', 'plf-lum'); lum.setAttribute('aria-hidden', 'true');
      function poserLa(i, c){ if(!zones[i]) return; var n = zones[i].cloneNode(true); ['id', 'tabindex', 'role', 'aria-label', 'aria-pressed'].forEach(function(a){ n.removeAttribute(a); }); n.classList.add(c); lum.appendChild(n); (DEDANS[i] || []).forEach(function(d){ if(ids.indexOf(d) < 0) poserLa(d, 'dedans'); }); }
      ids.forEach(function(i){ poserLa(i, 'on'); }); cam.insertBefore(lum, salle.nextSibling);
    }
    /* le lieu suivi au clavier porte un double trait, blanc et marine : il se voit sur toutes les couleurs */
    function viser(z){
      [].forEach.call(cam.querySelectorAll('.plf-foc'), function(n){ n.remove(); }); if(!z) return;
      ['nuit', ''].forEach(function(c){ var p = z.querySelector('.pf-fond').cloneNode(false); ['fill', 'stroke', 'style', 'id'].forEach(function(a){ p.removeAttribute(a); }); p.setAttribute('class', 'plf-foc ' + c); cam.appendChild(p); });
    }
    vue.addEventListener('focusin', function(e){ var z = e.target.closest && e.target.closest('.pf-z'); if(cam) viser(z && z.matches(':focus-visible') ? z : null); });
    vue.addEventListener('focusout', function(){ if(cam) viser(null); });

    /* --- choisir un lieu --- */
    function montrer(id, p){
      p = p || {}; id = lieu(id); if(!id || !cam) return false;
      var ids = zonesDe(id).filter(function(i){ return zones[i]; }), g = zones[ids[0]]; if(!g) return false;
      choisi = id; svg.classList.add('choisi'); vue.classList.add('plf-la'); allumer(ids);
      [].forEach.call(liste.querySelectorAll('[data-lieu]'), function(b){ var on = b.getAttribute('data-lieu') === id || zonesDe(b.getAttribute('data-lieu')).indexOf(id) > -1; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      ecrire(id, g, p.fiche); if(o.avant) o.avant(id);
      cadrer(ids, p.duree == null ? 560 : p.duree); if(o.change) o.change(id);
      if(p.clavier){ dernier = p.clavier; var h = fiche.querySelector('.plf-t>*'); if(h) h.focus({ preventScroll:true }); } else dernier = null;
      return true;
    }
    function lacher(p){
      if(!choisi) return; choisi = null; svg.classList.remove('choisi'); vue.classList.remove('plf-la'); allumer([]);
      [].forEach.call(liste.querySelectorAll('.on'), function(b){ b.classList.remove('on'); b.setAttribute('aria-pressed', false); });
      fiche.classList.remove('ouverte'); fiche.style.transform = ''; fiche.inert = true; if(o.ferme) o.ferme(); if(dernier && D.contains(dernier)) dernier.focus({ preventScroll:true }); dernier = null;
      if(!(p && p.sec)) entier(480); if(o.change) o.change('');
    }
    function ecrire(id, g, x){
      var l = LIEUX[id], n = o.titre || 'h2', h = '', u = x || {};
      h = '<div class="plf-t"><' + n + ' tabindex="-1">' + esc(u.nom || l.nom) + '</' + n + '><button type="button" class="plf-x" data-lacher aria-label="Fermer la fiche">' + CROIX + '</button></div>';
      if(!x && l.photos) h += '<div class="plf-p">' + l.photos.map(function(q){ return '<img src="/programme/img/' + q[0] + (GRAND.matches ? '' : '-s') + '.webp" alt="' + esc(q[1]) + '">'; }).join('') + '</div>';
      if(!x && l.photo) h += '<div class="plf-p une"><img src="' + l.photo[0] + '" alt="' + esc(l.photo[1]) + '"></div>';
      h += '<div class="plf-b"><p class="plf-ou">' + esc(u.ou || l.ou) + '</p><p class="plf-d">' + lie(u.txt || l.txt).replace('mieux-vivre', '<span style="white-space:nowrap">mieux-vivre</span>') + '</p>';
      var a = '';
      if(o.programme && l.garde) a += '<button type="button" class="plf-g" data-garder="lieu:' + l.garde + '" aria-pressed="false">' + COEUR + '<span>Ajouter à mon programme</span></button>';
      if(u.lien) a += '<a class="plf-v" href="' + esc(u.lien[0]) + '"><span>' + esc(u.lien[1]) + '</span></a>';
      else if(l.vue) a += '<a class="plf-v" href="/programme/?vue=' + l.vue + '" data-aller="' + l.vue + '"' + (l.bloc ? ' data-bloc="' + l.bloc + '"' : '') + '><span>' + esc(l.mot || 'En savoir plus') + '</span></a>';
      fiche.innerHTML = h + (a ? '<div class="plf-a">' + a + '</div>' : '') + '</div>';
      [].forEach.call(fiche.querySelectorAll('img'), function(i){ i.addEventListener('error', function(){ var p = i.parentNode; i.remove(); if(p && !p.children.length) p.remove(); }); });
      fiche.style.setProperty('--c', g.getAttribute('data-c')); fiche.style.setProperty('--on', g.getAttribute('data-on'));
      fiche.scrollTop = 0; fiche.style.transform = ''; fiche.inert = false; fiche.classList.add('ouverte'); if(o.apres) o.apres();
    }

    /* --- la liste --- */
    function lister(){
      function b(id, s){ var g = zones[zonesDe(id)[0]]; return '<button type="button" data-lieu="' + id + '" aria-pressed="false" style="--c:' + g.getAttribute('data-c') + '">' + (s ? '' : '<i></i>') + '<span>' + esc(s || LIEUX[id].nom.replace(/^L’e/, 'E')) + '</span>' + (s ? '' : COEUR) + '</button>'; }
      liste.innerHTML = '<div class="plf-ls">' + LISTE.map(function(i){ return b(i); }).join('') + '</div><div class="plf-sv">' + SERVICES.map(function(i){ return b(i[0], i[1]); }).join('') + '</div>';
    }
    liste.addEventListener('click', function(e){ var b = e.target.closest('[data-lieu]'); if(!b) return; var id = b.getAttribute('data-lieu'); if(choisi === id) lacher(); else montrer(id, { clavier:e.detail ? null : b }); });
    fiche.addEventListener('click', function(e){ if(e.target.closest('[data-lacher]')) lacher(); });
    cmd.addEventListener('click', function(e){ var b = e.target.closest('[data-cmd]'), v = taille(); if(!b) return; var c = b.getAttribute('data-cmd'); if(c === 'tout'){ if(choisi) lacher(); else entier(480); } else zoomer(v.w / 2, v.h / 2, c === 'plus' ? 1.5 : 1 / 1.5, 300); });

    /* un lieu gardé porte un cœur, sur le plan et dans la liste */
    function aimer(g){
      if(!cam) return; if(g) aimer.g = g; g = aimer.g || [];
      [].forEach.call(liste.querySelectorAll('[data-lieu]'), function(b){
        var id = b.getAttribute('data-lieu'), l = LIEUX[id], on = id === 'scene' ? g.some(function(c){ return c.indexOf('artiste:') === 0; }) : !!l.garde && g.indexOf('lieu:' + l.garde) > -1;
        b.classList.toggle('aime', on); zonesDe(id).forEach(function(z){ [].forEach.call(svg.querySelectorAll('[data-zone="' + z + '"]'), function(n){ n.classList.toggle('aime', on); }); });
      });
    }

    /* --- les gestes --- */
    var P = new Map(), G = null, tape = { t:0, x:0, y:0 };
    function point(e){ var r = vue.getBoundingClientRect(); return { x:e.clientX - r.left, y:e.clientY - r.top }; }
    function depart(){
      var a = Array.from(P.values()); G = { s:M.s, tx:M.tx, ty:M.ty, bouge:G ? G.bouge : false, t0:G ? G.t0 : performance.now(), x:a[0].x, y:a[0].y };
      if(a.length > 1){ G.mx = (a[0].x + a[1].x) / 2; G.my = (a[0].y + a[1].y) / 2; G.d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; }
    }
    vue.addEventListener('pointerdown', function(e){
      if(!cam || e.target.closest('.plf-cmd') || (e.pointerType === 'mouse' && e.button)) return;
      W.cancelAnimationFrame(vol); if(!P.size) G = null; P.set(e.pointerId, point(e)); depart();
      if(P.size > 1 || !vue.classList.contains('dort')) try { vue.setPointerCapture(e.pointerId); } catch(x){}
    });
    vue.addEventListener('pointermove', function(e){
      if(!P.has(e.pointerId) || !G) return; P.set(e.pointerId, point(e)); var a = Array.from(P.values());
      if(a.length === 1){
        var dx = a[0].x - G.x, dy = a[0].y - G.y; if(!G.bouge && Math.abs(dx) + Math.abs(dy) < 7) return;
        G.bouge = true; if(M.s <= M.fit * 1.02) return;            /* le plan entier est à l'écran : rien à faire glisser */
        vue.classList.add('tire'); M.tx = G.tx + dx; M.ty = G.ty + dy;
      } else {
        G.bouge = true; var s = Math.min(Math.max(G.s * Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) / G.d, M.fit * .8), M.fit * 6), r = s / G.s;
        M.s = s; M.tx = (a[0].x + a[1].x) / 2 - (G.mx - G.tx) * r; M.ty = (a[0].y + a[1].y) / 2 - (G.my - G.ty) * r;
      }
      M.libre = true; demander();
    });
    /* au doigt, un petit lieu se touche comme un grand : on lui prête un peu de place autour */
    function sous(e){
      var h = D.elementFromPoint(e.clientX, e.clientY), g = h && h.closest('.pf-z'), n = g && g.getAttribute('data-zone'), pris = null, mieux = 1e9;
      for(var k in zones){ var r = zones[k].querySelector('.pf-fond').getBoundingClientRect(), mx = Math.min(14, Math.max(0, (44 - r.width) / 2)), my = Math.min(14, Math.max(0, (44 - r.height) / 2)); if(!mx && !my && n) continue;
        if(e.clientX > r.left - Math.max(mx, 4) && e.clientX < r.right + Math.max(mx, 4) && e.clientY > r.top - Math.max(my, 4) && e.clientY < r.bottom + Math.max(my, 4)){ var a = r.width * r.height; if(a < mieux){ mieux = a; pris = k; } } }
      return pris || n;
    }
    function fin(e){
      if(!P.has(e.pointerId)) return; var p = P.get(e.pointerId); P.delete(e.pointerId); if(P.size){ depart(); return; }
      vue.classList.remove('tire'); var toque = G && !G.bouge && performance.now() - G.t0 < 500, avait = G && G.bouge; G = null;
      if(avait && M.libre) aller(M.s < M.fit * 1.03 && !choisi ? cadre() : borner(M), 300);
      if(!toque || e.type === 'pointercancel') return;
      var n = performance.now(), id;
      if(n - tape.t < 300 && Math.hypot(p.x - tape.x, p.y - tape.y) < 30){ tape.t = 0; if(!choisi || tape.id === choisi) { zoomer(p.x, p.y, 1.8, 320); return; } }
      id = sous(e); tape = { t:n, x:p.x, y:p.y, id:id };
      if(id){ if(id !== choisi) montrer(id); } else if(choisi) lacher();
    }
    vue.addEventListener('pointerup', fin); vue.addEventListener('pointercancel', fin);
    vue.addEventListener('wheel', function(e){
      if(!cam || (o.molette !== 'toujours' && !e.ctrlKey && !e.metaKey)) return; e.preventDefault(); W.cancelAnimationFrame(vol);
      var p = point(e), s = Math.min(Math.max(M.s * Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0018)), M.fit), M.fit * 5), r = s / M.s;
      var t = borner({ s:s, tx:p.x - (p.x - M.tx) * r, ty:p.y - (p.y - M.ty) * r }); M.s = t.s; M.tx = t.tx; M.ty = t.ty; M.libre = true; demander();
    }, { passive:false });
    /* Safari : le pincement ne doit pas agrandir la page */
    vue.addEventListener('gesturestart', function(e){ e.preventDefault(); });
    vue.addEventListener('touchmove', function(e){ if(e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive:false });

    /* --- le clavier : Tab d'un lieu à l'autre, Entrée ouvre, Échap referme, flèches et + − pour se déplacer --- */
    vue.tabIndex = -1;
    vue.addEventListener('keydown', function(e){
      var z = e.target.closest && e.target.closest('.pf-z'), v = taille();
      if(z && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); montrer(z.getAttribute('data-zone'), { clavier:z }); }
      else if(e.key === '+' || e.key === '=') zoomer(v.w / 2, v.h / 2, 1.4, 220);
      else if(e.key === '-') zoomer(v.w / 2, v.h / 2, 1 / 1.4, 220);
      else if(/^Arrow/.test(e.key) && M.s > M.fit * 1.02){ e.preventDefault(); aller(borner({ s:M.s, tx:M.tx + (e.key === 'ArrowLeft' ? 70 : e.key === 'ArrowRight' ? -70 : 0), ty:M.ty + (e.key === 'ArrowUp' ? 70 : e.key === 'ArrowDown' ? -70 : 0) }), 180); }
    });
    W.addEventListener('keydown', function(e){ if(e.key !== 'Escape' || !choisi || (o.ouvert && !o.ouvert())) return; e.preventDefault(); e.stopImmediatePropagation(); lacher(); }, true);

    /* tirer la fiche vers le bas pour la refermer */
    (function(){
      var g = null;
      fiche.addEventListener('pointerdown', function(e){ if(e.pointerType === 'mouse' || !e.target.closest('.plf-t') || e.target.closest('button')) return; g = { y:e.clientY, t:e.timeStamp, d:0 }; try { fiche.setPointerCapture(e.pointerId); } catch(x){} });
      fiche.addEventListener('pointermove', function(e){ if(!g) return; g.d = Math.max(0, e.clientY - g.y); fiche.style.transition = 'none'; fiche.style.transform = 'translateY(' + g.d + 'px)'; });
      function f(e){ if(!g) return; var d = g.d, v = d / Math.max(1, e.timeStamp - g.t); g = null; fiche.style.transition = ''; fiche.style.transform = ''; if(d > 90 || (v > .5 && d > 24)) lacher(); }
      fiche.addEventListener('pointerup', f); fiche.addEventListener('pointercancel', f);
    })();

    /* « Tu es ici » (QR codes sur place) */
    function ici(x, y){
      if(!cam) return; var g = D.createElementNS(NS, 'g'); g.setAttribute('class', 'plf-ici'); g.setAttribute('transform', 'translate(' + x + ' ' + y + ')'); g.setAttribute('role', 'img'); g.setAttribute('aria-label', 'Tu es ici');
      g.innerHTML = '<circle class="onde" r="4.200" fill="#E2704E" opacity=".45"/><circle r="2" fill="#E2704E" stroke="#fff" stroke-width=".9"/><rect x="-9.700" y="-10.300" width="19.400" height="6" rx=".5" fill="#0E1E3D"/><path d="M-1.500 -4.500H1.500L0 -2.700z" fill="#0E1E3D"/><text class="pf-titre" x="0" y="-5.900" font-size="3.700" text-anchor="middle" fill="#fff">Tu es ici</text>';
      cam.appendChild(g);
    }

    if(W.ResizeObserver) new ResizeObserver(function(){ if(!cam || !vue.clientWidth || M.dim === vue.clientWidth + 'x' + vue.clientHeight) return; var r = M.s / M.fit, f = cadre(); if(!f) return; M.fit = f.s; if(choisi) cadrer(zonesDe(choisi), 0); else if(!M.libre) aller(f, 0); else aller(borner({ s:f.s * r, tx:M.tx, ty:M.ty }), 0); }).observe(vue);
    return { preparer:preparer, montrer:montrer, lacher:lacher, entier:entier, aimer:aimer, ici:ici, choisi:function(){ return choisi; }, connait:lieu };
  }
  W.PlanFlore = { creer:function(o){ habiller(); return Plan(o); }, lieu:lieu, lieux:LIEUX };

  /* =====================================================================
     Dans le programme : mêmes appels qu'avant (preparer, ouvrir, voir, aimer), mêmes identifiants de lieux.
     ===================================================================== */
  var PG = W.PG, vp = D.getElementById('pa-vp'); if(!PG || !vp) return;
  var F = D.getElementById('f-plan') || vp.parentNode, $ = function(i){ return D.getElementById(i); };
  habiller([
    '#f-plan .pa-vp{flex:1000 1 0;min-height:0;max-height:calc(100vw*.92 + 10px);background:var(--grain,none),#085B8D}',
    '#f-plan .plf-liste{flex:1 0 auto;padding:8px 24px 6px}',
    '#f-plan .plf-fiche{position:absolute;left:0;right:0;bottom:0;z-index:6;max-height:78%}',
    '#f-plan .plf-prov{position:absolute;z-index:2;left:14px;top:14px;margin:0;padding:6px 9px 4px;background:#F8F8F3;color:#15395B;--p:var(--police-titre);font-size:13px;line-height:1;transform:rotate(-1.6deg);pointer-events:none;transition:opacity .2s}#f-plan .pres .plf-prov{opacity:0}',
    '@media(max-width:899px){#f-plan.plf-pris .plf-liste{display:none}#f-plan.plf-pris .pa-vp{flex:1 1 0;max-height:none;height:auto}}',
    '@media(max-width:899px) and (max-height:780px){#f-plan .feuille-h p{display:none}}@media(max-width:899px){#f-plan.plf-pris .feuille-h p{display:none}}',
    '@media(max-width:899px) and (max-height:700px){#f-plan .plf-liste{flex:1 1 auto;min-height:0;overflow-y:auto}#f-plan .pa-vp{flex:none;height:min(calc(100vw*.92),52vh)}}',
    '@media(min-width:900px){',
    '#f-plan .pa-vp{max-height:none}',
    '#f-plan .plf-liste{grid-area:2/2;min-height:0;overflow-y:auto;padding:6px 20px 14px 22px}#f-plan .plf-ls{grid-template-columns:minmax(0,1fr)}#f-plan .plf-liste button{min-height:min(46px,5.6vh);font-size:17px}#f-plan .plf-sv{gap:0 12px}#f-plan .plf-sv button{min-height:36px;font-size:14px}',
    '#f-plan .plf-fiche{position:relative;grid-area:2/2;align-self:start;width:auto;max-height:100%;transform:none;transition:none}#f-plan.plf-pris .plf-liste{visibility:hidden}#f-plan .plf-fiche .plf-t{padding-left:22px}#f-plan .plf-fiche .plf-b{padding-left:22px;padding-right:20px}',
    '}'
  ].join('\n'));
  /* les anciennes pièces de la feuille : la place reste, le contenu change */
  ['pa-map','pa-pois','pa-map-load'].forEach(function(i){ var n = $(i); if(n) n.hidden = true; });
  var anc = vp.querySelector('.pa-ctrl'); if(anc) anc.hidden = true;
  var fi = $('pa-place') || D.createElement('div'), li = $('pa-legend') || D.createElement('div'); fi.className = ''; li.className = ''; fi.removeAttribute('style');
  if(!li.parentNode) F.appendChild(li); F.appendChild(fi);
  var prov = D.createElement('p'); prov.className = 'plf-prov'; prov.textContent = 'Provisoire'; vp.appendChild(prov);
  function ouvert(){ return PG.feuille() === 'plan'; }
  var plan = Plan({ vue:vp, fiche:fi, liste:li, titre:'h3', programme:true, molette:'toujours', ouvert:ouvert,
    reserve:function(){ return GRAND.matches ? 0 : vp.offsetTop + vp.offsetHeight - (F.clientHeight - fi.offsetHeight); },
    apres:function(){ PG.coeurs(); },
    avant:function(){ F.classList.add('plf-pris'); }, ferme:function(){ F.classList.remove('plf-pris'); },
    change:function(id){ if(!ouvert()) return; try { history.replaceState(history.state, '', PG.url({ plan:id })); } catch(x){} } });
  W.PGPlan = {
    aimer:function(){ plan.aimer(PG.gardes()); },
    preparer:function(){ return plan.preparer().then(function(){ plan.aimer(PG.gardes()); }); },
    voir:function(z){ plan.preparer().then(function(){ plan.montrer(z); }); },
    ouvrir:function(z){ plan.preparer().then(function(ok){ if(!ok) return; plan.aimer(PG.gardes()); if(plan.choisi()) plan.lacher({ sec:true }); plan.entier(0); if(z) plan.montrer(z, { duree:640 }); }); }
  };
})();
