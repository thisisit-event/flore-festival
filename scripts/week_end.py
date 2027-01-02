#!/usr/bin/env python3
"""Fabrique /sejour/ et une page par lieu (/sejour/<lieu>/), puis les ajoute au plan du site.

  python3 scripts/week_end.py

Lit assets/data/sejour.json (lieux qui ont envoyé leurs photos, écrit par l'outil séjour) et scripts/week_end/ :
modele.html (en-tête, bandeau, pied), activites.json, autres-hotels.json, textes.json (nos mots pour un lieu sans présentation).
Ne jamais corriger une page générée à la main : corriger ici ou dans les données, puis relancer."""
import hashlib, html, json, os, re, shutil, unicodedata
from datetime import date
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = R + '/scripts/week_end/'
lire = lambda p: open(p, encoding='utf-8').read()
charge = lambda p: json.loads(lire(p))
e = lambda t: html.escape(t, quote=True)
T = lambda t: e(t).replace('Bourg-en-Bresse', '<span class="tenu">Bourg-en-Bresse</span>')
v = lambda p: p + '?v=' + hashlib.sha1(open(R + p, 'rb').read()).hexdigest()[:9]
src = lire(W + 'modele.html')
CATS = [('dormir', 'Dormir', 'Où dormir'), ('manger', 'Manger', 'Où manger'), ('nature', 'Nature', 'Nature et grand air'), ('patrimoine', 'Villages', 'Patrimoine et villages'), ('famille', 'En famille', 'En famille')]
GENRE = {'hotel': ('dormir', 'Hôtel'), 'hebergement': ('dormir', 'Hébergement'), 'restaurant': ('manger', 'Restaurant'), 'activite': ('famille', 'Sortie'), 'office': ('famille', 'Office de tourisme')}
SORTE = {'nature': 'Nature', 'patrimoine': 'Patrimoine', 'famille': 'En famille'}
NOMS = {'arrivee_depart': 'Arrivée et départ', 'petit_dej': 'Petit-déjeuner', 'parking': 'Parking', 'accessibilite': 'Accès', 'reservation': 'Réservation', 'horaires': 'Horaires', 'duree': 'Durée', 'age': 'Âge', 'tarifs': 'Tarifs', 'telephone': 'Téléphone'}
web = lambda u: u if re.match(r'https?://', u or '') else None

textes = charge(W + 'textes.json'); lieux = []
for h in charge(R + '/assets/data/sejour.json')['lieux']:
    ph = [p for p in h.get('photos') or [] if web(p.get('url'))]
    if not ph or h['type'] not in GENRE or not h.get('duree_min') or not h.get('lat'): continue
    t = textes.get(h['slug'], {}); cat, sorte = GENRE[h['type']]; sorte = t.get('sorte', sorte); inf = h.get('infos') or {}
    ordre = [i for i in t.get('ordre_photos', range(len(ph))) if i < len(ph)]; ordre += [i for i in range(len(ph)) if i not in ordre]
    mots = inf.get('presentation') if isinstance(inf.get('presentation'), str) else ''
    phrase = f"{sorte} à {h['duree_min']} min d'Ainterexpo."
    lieux.append(dict(slug=h['slug'], repere=t.get('repere'), cat=cat, sorte=sorte, nom=h['nom'], court=t.get('court') or (re.split(r'(?<=[.!?])\s', mots)[0] if mots else phrase), long=mots or t.get('long') or phrase,
                      commune=h['commune'], adresse=h.get('adresse'), min=h['duree_min'], km=h.get('distance_km'), lat=h['lat'], lng=h['lng'], photos=[ph[i]['url'] for i in ordre], alt=None,
                      credit=ph[0].get('credit'), site=web(h.get('site')), insta=(re.fullmatch(r'@?([\w.]+)', str(inf.get('instagram') or '').strip()) or [None, None])[1], schema={'hotel': 'Hotel', 'hebergement': 'LodgingBusiness', 'restaurant': 'Restaurant'}.get(h['type'], 'TouristAttraction'), tel=inf.get('telephone'), offre=h.get('offre'), savoir=[(n, inf[k]) for k, n in NOMS.items() if isinstance(inf.get(k), str) and inf[k]]))
for a in charge(W + 'activites.json'): lieux.append(dict(a, sorte=SORTE[a['cat']], adresse=None, km=None, credit=None, offre=None, insta=None, schema='TouristAttraction', tel=None, savoir=[]))

FL = '<svg class="d fleche" aria-hidden="true"><use href="/assets/fait-main/signes.svg#fleche"/></svg>'
def ou(l): return l['sorte'] + (', ' + e(l['commune']) if l['commune'] not in l['nom'] else '')
def image(l, i, tailles):
    p = l['photos'][i]
    return f'src="{p}"' + (f' srcset="{l["petite"]} 660w, {p} 1320w" sizes="{tailles}"' if i == 0 and l.get('petite') else '')
def suite(l): return ''.join(', ' + e(x.strip()) for x in l['offre']['texte'].split(',')[1:])   # les conditions du lieu, toujours affichées
def remise(l):   # l'offre donnée par le lieu, visible dès la liste
    o = l['offre'] or {}
    return f'<p class="we-remise"><b>{e(o["texte"].split(",")[0])}</b>' + (f'<span>Code {e(o["code"])}{suite(l)}</span>' if o.get('code') else '<span>Pour les festivaliers FLORE</span>') + '</p>' if o.get('texte') else ''
def carte(l, large=False):
    P = l['photos'][:5]; n = len(P)
    ph = ''.join(f'<img {image(l, i, "(max-width:900px) 80vw, " + ("(max-width:1399px) 720px, " if large else "") + "360px")} alt="{e(l["alt"] or l["nom"] + ", " + l["sorte"].lower() + " à " + l["commune"]) if i == 0 else ""}" width="1400" height="934" loading="lazy" decoding="async">' for i, p in enumerate(P))
    plus = ('<span class="we-pts" aria-hidden="true">' + '<i></i>' * n + '</span>' + f'<button class="we-fl av" type="button" aria-label="Photo précédente">{FL}</button><button class="we-fl ap" type="button" aria-label="Photo suivante">{FL}</button>') if n > 1 else ''
    return f'''<article class="we-carte" data-slug="{l['slug']}"><div class="we-ph{' plus' if n > 1 else ''}"><div class="we-film">{ph}</div>{plus}<span class="we-min"><b>{l['min']} min</b></span></div>
<h3><a href="/sejour/{l['slug']}/">{T(l['nom'])}</a></h3><p class="we-ou">{ou(l)}</p><p>{e(l['court'])}</p>{remise(l)}</article>'''
def tete(titre, desc, url, fil, extra='', photo=None, alt=''):
    t = src[:src.index('</head>')]
    t = re.sub(r'<title>.*?</title>', lambda m: f'<title>{e(titre)}</title>', t)
    t = re.sub(r'(<meta (?:name="(?:description|twitter:description)"|property="og:description") content=")[^"]*', lambda m: m[1] + e(desc), t)
    t = re.sub(r'(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*', lambda m: m[1] + e(titre), t)
    t = t.replace('https://flore-festival.fr/sejour/"', 'https://flore-festival.fr' + url + '"')
    if photo:   # quand on partage la page d'un lieu, c'est sa photo qui s'affiche
        t = re.sub(r'(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*', lambda m: m[1] + e(photo), t)
        t = re.sub(r'<meta property="og:image:(?:width|height)"[^>]*>\n?', '', t)
        t = re.sub(r'(<meta property="og:image:alt" content=")[^"]*', lambda m: m[1] + e(alt), t)
    fils = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': 'https://flore-festival.fr' + u} for i, (n, u) in enumerate(fil)]}
    t = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: '<script type="application/ld+json">' + json.dumps(fils, ensure_ascii=False) + '</script>', t, count=1, flags=re.S)
    return t + f'<link rel="stylesheet" href="{v("/assets/week-end.css")}">\n{extra}</head>\n'
NAV = src[src.index('<!-- ===================== NAV'):src.index('<header')]; HEADER = src[src.index('<header'):src.index('</header>') + 9]
FIN = src[src.index('<section class="bande bleu-affiche sur-nuit sj-fin">'):src.index('</main>')]
FIN = FIN.replace('<a class="lien-main" href="/infos-pratiques/#loger"><span>Trouver un hébergement</span>', '<a class="lien-main" href="/infos-pratiques/"><span>Préparer ma venue</span>')
PIED = src[src.index('<!-- ===================== FOOTER'):src.index('<script>\n// Filtres')] + f'<script src="{v("/assets/week-end.js")}" defer></script>\n' + src[src.index('<script src="/assets/transitions.js'):]
don = lambda L, H=(): json.dumps([dict(s=l['slug'], n=l['nom'], r=l.get('repere') or l['nom'], m=l['min'], a=l['lat'], o=l['lng'], c=l['cat']) for l in L] +
    [dict(s=h['cle'], n=h['nom'], r=h['repere'], m=h['min'], a=h['lat'], o=h['lng'], c='dormir', u=h['site']) for h in H if h.get('lat')], ensure_ascii=False).replace('</', '<\\/')
AUTO = '<!-- Page fabriquée par scripts/week_end.py (données : assets/data/sejour.json et scripts/week_end/). Ne pas corriger à la main. -->\n'
def ecrire(ch, t):
    p = R + ch; os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f: f.write(t.replace('<html lang="fr">\n', '<html lang="fr">\n' + AUTO, 1))

# --- la liste
cle = lambda t: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', t.lower()))
faits = {cle(l['nom']) for l in lieux} | {cle(l['site'].split('?')[0]) for l in lieux if l['site']}
autres = [h for h in charge(W + 'autres-hotels.json') if cle(h['nom']) not in faits and cle(h['site'].split('?')[0]) not in faits]
for h in autres: h['cle'] = 'h-' + cle(h['nom'])
liste = '<div class="we-autres"><h3>Aussi à côté</h3><ul>' + ''.join(f'<li><a data-slug="{h["cle"]}" href="{e(h["site"])}" target="_blank" rel="noopener"><span>{e(re.sub(" Bourg-en-Bresse(?: Sud)?", "", h["nom"]))}</span><b>{h["min"]} min</b></a></li>' for h in autres) + '</ul></div>' if autres else ''
blocs = onglets = ''
for k, court, titre in CATS:
    L = sorted([l for l in lieux if l['cat'] == k], key=lambda l: l['min'])
    if not L: continue
    onglets += f'<button type="button" data-cat="{k}" aria-pressed="false">{court}</button>'
    blocs += f'<section class="we-bloc" data-cat="{k}" id="{k}"><h2>{titre}</h2><div class="we-rang{" we-dormir" if k == "dormir" else ""}">' + ''.join(carte(l, i == 0 and k != 'dormir') for i, l in enumerate(L)) + (liste if k == 'dormir' else '') + '</div></section>\n'
page = tete('Où dormir et que faire autour de Bourg-en-Bresse · Week-end FLORE', "Où dormir et que faire autour de Bourg-en-Bresse le week-end du 17 avril 2027 : hôtels, lacs, villages et grands espaces de l'Ain.", '/sejour/', [('Accueil', '/'), ('Prolonge ton week-end', '/sejour/')],
            '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@type': 'ItemList', 'name': 'Où dormir et que faire autour de Bourg-en-Bresse', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': l['nom'], 'url': f'https://flore-festival.fr/sejour/{l["slug"]}/'} for i, l in enumerate(lieux)]}, ensure_ascii=False).replace('</', '<\\/') + '</script>\n')
page += '<body class="fm">\n' + NAV + HEADER + f'''
<main>
<section class="bande we" id="activites" data-flux="sejour"><div class="wrap">
  <div class="we-onglets" role="group" aria-label="Choisir une envie"><button type="button" class="active" data-cat="tout" aria-pressed="true">Tout</button>{onglets}<button class="we-voir" type="button" data-carte>La carte</button></div>
  <div class="we-deux"><div class="we-liste">{blocs}</div>
  <aside class="we-plan" aria-label="Carte des lieux"><button class="we-fermer" type="button" data-carte>Fermer la carte</button><div id="we-map"></div></aside></div>
</div></section>
{FIN}</main>
<script type="application/json" id="we-lieux">{don(lieux, autres)}</script>
{PIED}'''
ecrire('/sejour/index.html', page)

# --- « Se loger » dans les infos pratiques : les hôtels qui nous ont répondu d'abord, entre les deux repères LOGER
DORT = sorted([l for l in lieux if l['cat'] == 'dormir'], key=lambda l: (not (l['offre'] or {}).get('texte'), l['min']))
def hotel(l):
    res = f'<a class="lien-main" href="{e(l["site"])}" target="_blank" rel="noopener"><span>Réserver chez eux</span>{FL}</a>' if l['site'] else ''
    return f'''<article class="lg-carte"><a class="lg-ph" href="/sejour/{l['slug']}/" tabindex="-1" aria-hidden="true"><img src="{l['photos'][0]}" alt="" width="1400" height="934" loading="lazy" decoding="async"><span class="we-min"><b>{l['min']} min</b></span></a>
<h3>{T(l['nom'])}</h3><p class="lg-mot">{e(l['court'])}</p>{remise(l)}<p class="liens"><a class="lien-main" href="/sejour/{l['slug']}/"><span>Photos et infos</span>{FL}</a>{res}</p></article>'''
inf = lire(R + '/infos-pratiques/index.html'); D1, D2 = '<!-- LOGER : fabriqué par scripts/week_end.py -->', '<!-- /LOGER -->'
if D1 in inf and DORT:
    ext = lambda u, t: f'<a class="lien-main" href="{u}" target="_blank" rel="noopener"><span>{t}</span>{FL}</a>'
    codes = ''.join(f'<p class="we-remise"><b><a href="/sejour/{l["slug"]}/">{e(l["nom"])}</a> : {e(l["offre"]["texte"].split(",")[0])}</b><span>Code {e(l["offre"]["code"])}{suite(l)}</span></p>' for l in lieux if l['cat'] != 'dormir' and (l['offre'] or {}).get('code'))
    a, z = inf.index(D1) + len(D1), inf.index(D2)
    inf = inf[:a] + f'''
  <div class="wrap lg">
    <div class="lg-tete"><h2>Se loger</h2><p class="chapo">Ces hôtels ont préparé leur fiche pour les festivaliers FLORE. Tu réserves directement chez eux, pour la nuit du samedi 17 au dimanche 18 avril. Les minutes sont en voiture, jusqu'au festival.</p></div>
    <div class="lg-rang n{min(len(DORT), 3)}">{''.join(map(hotel, DORT))}</div>
    <div class="lg-bas"><div>{liste}</div>
    <div class="lg-plus"><h3>Plutôt un gîte ou un appart&nbsp;?</h3><p>Entre copines ou en famille, il y a aussi des maisons au calme dans tout le coin.</p><p class="liens">{ext('https://www.gites-de-france-ain.com/', 'Gîtes de France')}{ext('https://www.airbnb.fr/s/Bourg-en-Bresse--France/homes?checkin=2027-04-17&checkout=2027-04-18', 'Airbnb')}{ext('https://www.booking.com/searchresults.html?ss=Bourg-en-Bresse&checkin=2027-04-17&checkout=2027-04-18', 'Booking.com')}</p>
    <h3>Et le dimanche&nbsp;?</h3><p>Lacs, villages, escape game&nbsp;: nos idées pour rester un peu plus.</p>{codes}<p class="liens"><a class="lien-main" href="/sejour/"><span>Découvrir le week-end</span>{FL}</a></p></div></div>
  </div>
  ''' + inf[z:]
    inf = re.sub(r'/assets/week-end\.css\?v=\w+', v('/assets/week-end.css'), inf); inf = re.sub(r'/assets/infos\.css\?v=\w+', v('/assets/infos.css'), inf)
    with open(R + '/infos-pratiques/index.html', 'w', encoding='utf-8') as f: f.write(inf)

# --- une page par lieu
def dist(a, b): return ((a['lat'] - b['lat'])**2 + ((a['lng'] - b['lng']) * .69)**2)**.5
for d in os.listdir(R + '/sejour'):   # un lieu retiré des données : sa page part avec lui
    p = f'{R}/sejour/{d}'
    if os.path.isdir(p) and d not in {l['slug'] for l in lieux} and os.listdir(p) == ['index.html'] and AUTO in lire(p + '/index.html'): shutil.rmtree(p)
for l in lieux:
    n = len(l['photos']); nom = l['alt'] or f"{l['nom']}, {l['sorte'].lower()} à {l['commune']}"
    ph = ''.join(f'<img {image(l, i, "(max-width:900px) 100vw, 640px")} alt="{e(nom)}{f", photo {i + 1}" if n > 1 else ""}" width="1400" height="934" {"fetchpriority" if i == 0 else "loading"}="{"high" if i == 0 else "lazy"}" decoding="async">' for i, p in enumerate(l['photos']))
    dl = ''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in l['savoir'])
    route = f'<b>{l["min"]} min</b> en voiture d’Ainterexpo' + ('' if l['commune'] == 'Bourg-en-Bresse' else ', à <span class="tenu">Bourg-en-Bresse</span>') + (f' ({format(l["km"], "g").replace(".", ",")}\u00a0km)' if l['km'] else '')
    iti = 'https://www.google.com/maps/dir/?api=1&destination=' + (re.sub(r'[ ,]+', '+', l['adresse']) if l['adresse'] else f'{l["lat"]},{l["lng"]}')
    bouton = f'<a class="btn btn-ink" href="{e(l["site"])}" target="_blank" rel="noopener">{"Réserver chez eux" if l["cat"] == "dormir" else "Voir leur site"}</a>' if l['site'] else ''
    o = l['offre'] or {}
    offre = f'<div class="we-offre"><p><b>Offre festivaliers</b></p><p>{e(o["texte"])}{"<br>Code : <b>" + e(o["code"]) + "</b>" if o.get("code") else ""}</p></div>' if o.get('texte') else ''
    pres = sorted([x for x in lieux if x is not l and (l['cat'] != 'dormir' or x['cat'] != 'dormir')], key=lambda x: dist(l, x))[:3]
    m = re.match(r'(.*?),?\s*(\d{5})\s+(.+)$', l['adresse'] or '')
    adr = {'@type': 'PostalAddress', 'addressLocality': m[3] if m else l['commune'], 'addressRegion': 'Auvergne-Rhône-Alpes', 'addressCountry': 'FR'}
    if m: adr.update(streetAddress=m[1], postalCode=m[2])
    ld = {'@context': 'https://schema.org', '@type': l['schema'], 'name': l['nom'], 'description': l['court'], 'image': l['photos'], 'geo': {'@type': 'GeoCoordinates', 'latitude': l['lat'], 'longitude': l['lng']}, 'address': adr}
    if l['site']: ld['url'] = l['site']
    if l['tel']: ld['telephone'] = l['tel']
    if l['insta']: ld['sameAs'] = ['https://www.instagram.com/' + l['insta'] + '/']
    ici = 'Bourg-en-Bresse' in l['nom']; base = l['nom'] + (' : ' + l['sorte'].lower() + f" à {l['min']} min d'Ainterexpo" if l['cat'] in ('dormir', 'manger') else '' if ici else ' à Bourg-en-Bresse' if l['commune'] == 'Bourg-en-Bresse' else f" à {l['min']} min de Bourg-en-Bresse")
    titre = base + (' : photos et itinéraire' if len(base) < 40 else '') + (' · FLORE' if len(base) < 58 else '')
    desc = f"{l['court']} À {l['min']} min en voiture d'Ainterexpo, à Bourg-en-Bresse" + (', avec une offre pour les festivaliers FLORE.' if o.get('texte') else ' : photos, carte et itinéraire.')
    if len(desc) > 160: desc = f"{l['court']} À {l['min']} min en voiture d'Ainterexpo, à Bourg-en-Bresse."
    al = l.get('alerte'); alerte = f'<div class="we-alerte" role="note"><p><b>{e(al["titre"])}</b></p><p>{e(al["texte"])}</p></div>' if al else ''
    p = tete(titre, desc, f'/sejour/{l["slug"]}/', [('Accueil', '/'), ('Prolonge ton week-end', '/sejour/'), (l['nom'], f'/sejour/{l["slug"]}/')],
             '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('</', '<\\/') + '</script>\n', l['photos'][0], nom)
    p += '<body class="fm clair">\n' + NAV + f'''
<main class="fiche">
<section class="bande"><div class="wrap">
  <a class="lien-main we-retour" href="/sejour/">{FL}<span>Tout le week-end</span></a>
  <h1 class="titre">{T(l['nom'])}</h1>
  <p class="we-sous">{ou(l)}, à {route}.</p>
  <div class="{'we-solo' if n < 5 else 'we-large'}"><div class="we-vues"><div class="we-cadre"><div class="we-galerie n{min(n, 5)}">{ph}</div>{f'<button class="we-tout" type="button">Voir les {n} photos</button>' if n > 1 else ''}</div>{f'<p class="note we-credit">Photos : {e(l["credit"])}</p>' if l['credit'] else ''}</div>
  <div class="we-corps"><div class="we-texte"><p class="we-long">{e(l['long'])}</p>{alerte}{f'<dl>{dl}</dl>' if dl else ''}{offre}</div>
  <aside class="we-boite" aria-label="Y aller">{bouton}<a class="btn btn-ink we-iti" href="{e(iti)}" target="_blank" rel="noopener">Itinéraire</a>{f'<a class="lien-main we-insta" href="https://www.instagram.com/{l["insta"]}/" target="_blank" rel="noopener"><span>Leur Instagram</span></a>' if l['insta'] else ''}{f'<p>{T(l["adresse"])}</p>' if l['adresse'] else ''}<div id="we-map" class="petite"></div></aside></div></div>
</div></section>
<section class="bande we-pres" style="--fond:var(--papier-2)"><div class="wrap"><h2>{'À faire à côté' if l['cat'] == 'dormir' else 'Dans le même coin'}</h2><div class="we-rang trois">{''.join(map(carte, pres))}</div>{'' if l['cat'] == 'dormir' else f'<a class="lien-main we-dodo" href="/sejour/#dormir"><span>Où dormir près du festival</span>{FL}</a>'}</div></section>
{FIN}</main>
<script type="application/json" id="we-lieux">{don([l])}</script>
{PIED.replace('window.scrollY > 30', 'true')}'''
    ecrire(f'/sejour/{l["slug"]}/index.html', p)

# --- le plan du site
s = lire(R + '/sitemap.xml'); vieux = dict(re.findall(r'<loc>https://flore-festival\.fr(/sejour/[^<]+/)</loc>\s*<lastmod>([^<]+)', s))
s = re.sub(r'  <url>\s*<loc>https://flore-festival\.fr/sejour/[^<]+/</loc>.*?</url>\n', '', s, flags=re.S)
bloc = ''.join(f'  <url>\n    <loc>https://flore-festival.fr/sejour/{l["slug"]}/</loc>\n    <lastmod>{vieux.get("/sejour/" + l["slug"] + "/", date.today().isoformat())}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n' + ''.join(f'    <image:image><image:loc>{e(p)}</image:loc></image:image>\n' for p in l['photos']) + '  </url>\n' for l in lieux)
fin = s.index('</url>\n', s.index('<loc>https://flore-festival.fr/sejour/</loc>')) + 7
with open(R + '/sitemap.xml', 'w', encoding='utf-8') as f: f.write(s[:fin] + bloc + s[fin:])
print(len(lieux), 'lieux, une page chacun ;', len(autres), 'autres hôtels en liste')
