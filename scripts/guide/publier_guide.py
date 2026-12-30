#!/usr/bin/env python3
"""Génère le Guide FLORE à partir des fiches exposants publiées (décision de Morgan du 13/12/2026).

Source unique : assets/data/exposants.json, écrit par scripts/exposants/publier.py (fiches validées et mises en
ligne par FLORE). Le Guide n'a plus de formulaire ni de fiches à part : chaque adresse renvoie à la fiche exposant.

Écrit :
  guide/index.html                 la carte et la liste (HTML statique, lisible par Google)
  guide/<ville>/index.html         une page par ville (« Sans gluten et sans lactose à Lyon »)
  sitemap.xml                      les pages du Guide, entre deux repères

Usage :
  python3 -I scripts/guide/publier_guide.py          fiches réelles seulement
  python3 -I scripts/guide/publier_guide.py --test   ajoute les fiches de test (pages en noindex, à ne pas committer)

Habillage du 25/12/2026 : fait-main.css et guide-fait-main.css (classes gd-*). Les numéros de version des fichiers
communs sont lus dans index.html (page d'accueil), pour ne jamais revenir en arrière quand ils changent.

Appelé automatiquement à la fin de scripts/exposants/publier.py. Ne pousse rien.
"""
import hashlib, json, os, re, shutil, sys, unicodedata, html

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SOURCE = os.path.join(RACINE, 'assets', 'data', 'exposants.json')
GUIDE = os.path.join(RACINE, 'guide')
MARQUE = '.genere-par-guide'                # seuls ces dossiers de ville peuvent être effacés
SITE = 'https://flore-festival.fr'
VERSION_JS = '20261213c'                    # assets/guide.js

FAMILLES = [('restaurants', 'Restaurants'), ('boutiques', 'Boutiques'), ('artisans', 'Ateliers'), ('marches', 'Marchés'), ('marques', 'Marques')]
PAR_LIEU = {'Restaurant ou salon de thé': 'restaurants', 'Boutique ouverte au public': 'boutiques',
            'Atelier ouvert au public': 'artisans', 'Sur les marchés': 'marches'}


def h(s):
    return html.escape(str(s or ''), quote=True)


def empreinte(fichier):
    """Numéro d'un style propre au Guide : l'empreinte de son contenu. Il change tout seul quand le style change."""
    with open(os.path.join(RACINE, fichier.lstrip('/')), 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:9]


def version(fichier, secours):
    """Numéro de version d'un fichier commun, tel que la page d'accueil l'appelle."""
    try:
        m = re.search(re.escape(fichier) + r'\?v=(\w+)', open(os.path.join(RACINE, 'index.html'), encoding='utf-8').read())
    except OSError:
        m = None
    return m.group(1) if m else secours


def typo(s):
    """Espaces insécables avant « ? ! : ; » et dans les dates, hors balises, scripts et données."""
    bouts = re.split(r'(<script\b.*?</script>|<[^>]+>)', s, flags=re.S)
    for i in range(0, len(bouts), 2):
        bouts[i] = re.sub(r'(?<=\S) (?=[?!:;»](?:\s|$))', '\u00a0', bouts[i])
        bouts[i] = re.sub(r'(\d) (?=(?:€|%|h\b|ans\b|min\b|km\b|avril\b))', '\\1\u00a0', bouts[i])
        bouts[i] = re.sub(r'(?<![\w-])Bourg-en-Bresse(?![\w-])', '<span class="bb">Bourg-en-Bresse</span>', bouts[i])
    return ''.join(bouts)


def simple(t):
    t = unicodedata.normalize('NFD', (t or '').lower())
    return re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in t if unicodedata.category(c) != 'Mn')).strip('-')


def niveau(produits, cle):
    if not produits:
        return None
    if all(p.get(cle) for p in produits):
        return 'tout'
    return 'options' if any(p.get(cle) for p in produits) else None


def entree(e):
    lp = e.get('lieu_physique') or {}
    P = e.get('produits') or []
    geo = e.get('geo') or {}
    ville = lp.get('ville') or geo.get('ville') or e.get('ville') or ''
    return {
        'slug': e['slug'], 'nom': e.get('nom') or e['slug'], 'fiche': '/nos-exposants/' + e['slug'] + '/',
        'logo': e.get('logo_url'), 'couleur': e.get('couleur'), 'activite': e.get('activite') or '',
        'texte': e.get('texte_court') or '', 'famille': PAR_LIEU.get(lp.get('type'), 'marques'),
        'lieu_type': lp.get('type') or 'Marque', 'adresse': ', '.join(x for x in (lp.get('adresse'), (lp.get('code_postal') or '') + ' ' + (lp.get('ville') or '')) if x and x.strip()),
        'ville': ville, 'ville_slug': simple(ville), 'region': geo.get('region') or '',
        'lat': geo.get('lat'), 'lng': geo.get('lng'),
        'sg': niveau(P, 'sans_gluten'), 'sl': niveau(P, 'sans_lactose'), 'vegan': niveau(P, 'vegan'),
        'produits': [p.get('nom') for p in P if p.get('nom')][:40],
        'site': (e.get('liens') or {}).get('site'), 'festival': e.get('zone') or '', 'test': bool(e.get('test')),
    }


# ----------------------------------------------------------------------------------------------- Gabarit
FLECHE = '<svg class="d fleche" aria-hidden="true"><use href="/assets/fait-main/signes.svg#fleche"/></svg>'
DESSIN = ('<img class="gd-dessin" src="/assets/fait-main/objets/carte-ville.webp" srcset="/assets/fait-main/objets/carte-ville-s.webp 900w, '
          '/assets/fait-main/objets/carte-ville.webp 1803w" sizes="(max-width:900px) 300px, 62vw" alt="" width="1803" height="846">')


def lien(href, texte):
    return '<a class="lien-main gd-lien" href="%s"><span>%s</span>%s</a>' % (href, texte, FLECHE)


def entete(titre, description, canonique, indexer, jsonld, avec_carte=True):
    return '''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<!-- Suivi des erreurs (Sentry, UE) : réglages puis Loader Script, en premier -->
<script src="/assets/sentry-init.js?v=%(vs)s"></script>
<script src="https://js-de.sentry-cdn.com/0b144e0ba9fae2bce688acb0d4967d56.min.js" crossorigin="anonymous"></script>
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>%(t)s</title>
<meta name="description" content="%(d)s">
<meta name="robots" content="%(r)s">
<link rel="canonical" href="%(c)s">
<meta name="theme-color" content="#15395B">
<link rel="icon" href="/guide/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/guide/favicon-32x32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/guide/apple-touch-icon.png">
<link rel="manifest" href="/guide/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Le Guide FLORE">
<meta property="og:title" content="%(t)s">
<meta property="og:description" content="%(d)s">
<meta property="og:url" content="%(c)s">
<meta property="og:image" content="https://flore-festival.fr/assets/partage-flore-festival.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/inter-gras.woff2" as="font" type="font/woff2" crossorigin>
%(l)s<link rel="stylesheet" href="/assets/flore.css?v=%(vf)s">
<link rel="stylesheet" href="/assets/fait-main.css?v=%(vm)s">
<link rel="stylesheet" href="/assets/guide-fait-main.css?v=%(v)s">
<script type="application/ld+json">%(j)s</script>
</head>
<body class="gd fm achat-visible">
<header class="gd-barre">
  <a class="gd-marque" href="/guide/" aria-label="Le Guide FLORE, accueil"><img src="/assets/logo-flore-white.png" alt="FLORE" width="84" height="36"><span>Le Guide</span></a>
  <nav class="gd-nav" aria-label="Guide">
    <a href="/guide/#carte">La carte</a>
    <a href="/guide/#villes">Par ville</a>
    <a class="gd-nav-fest" href="/"><span>FLORE Festival</span>%(f)s</a>
    <a class="btn btn-sun gd-billets" href="/#billetterie"><span class="gd-long">Billetterie</span><span class="gd-court" aria-hidden="true">Billets</span></a>
  </nav>
</header>
''' % {'t': h(titre), 'd': h(description), 'c': h(canonique), 'r': 'index, follow' if indexer else 'noindex, follow',
       'j': json.dumps(jsonld, ensure_ascii=False).replace('</', '<\\/'), 'v': empreinte('/assets/guide-fait-main.css'), 'f': FLECHE,
       'l': '<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin>\n' if avec_carte else '',
       'vf': version('/assets/flore.css', '20261224m'), 'vm': version('/assets/fait-main.css', '20261225v3'), 'vs': version('/assets/sentry-init.js', '20261215b')}


def pied(avec_carte=True):
    return typo('''<footer class="gd-pied">
  <div class="gd-pied-in">
    <div><b>Le Guide FLORE</b><p>Tout est sans gluten. Au Jardin des Saveurs et aux bars, tout est aussi sans lactose. En Boutique, chaque produit indique s'il contient du lactose. Un projet de FLORE Festival.</p></div>
    <div><b>Vous êtes une marque ou un artisan ?</b><p>Les adresses du Guide sont celles des exposants de FLORE Festival.</p>''' + lien('/exposants/', 'Exposer à FLORE') + '''</div>
    <div><b>Le festival</b><p>Samedi 17 avril 2027, Ainterexpo, Bourg-en-Bresse.</p>''' + lien('/', 'flore-festival.fr') + '''</div>
  </div>
  <p class="gd-prudence">Les informations viennent des fiches des exposants, relues par FLORE. Elles ne remplacent pas un avis médical : en cas d'allergie ou de maladie cœliaque, confirme toujours sur place, notamment pour les risques de contamination croisée.</p>
  <p class="gd-mentions"><span>© MG Entertainment</span> <a href="/">FLORE Festival</a> <button type="button" class="lgl-link" data-legal="mentions">Mentions légales</button> <button type="button" class="lgl-link" data-legal="confidentialite">Confidentialité</button> <span class="sf-lang" aria-label="Langue du site"><a href="/" lang="fr" title="Français" aria-current="true">FR</a><a href="/en/" lang="en" title="English">EN</a><a href="/italia/" lang="it" title="Italiano">IT</a><a href="/deutschland/" lang="de" title="Deutsch">DE</a><a href="/espana/" lang="es" title="Español">ES</a></span></p>
</footer>
''') + ('''<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin></script>
<script src="/assets/guide.js?v=%s"></script>
''' % VERSION_JS if avec_carte else '') + '''<script>try{var o=/[?&]o=([a-z0-9-]{1,30})(?:&|$)/.exec(location.search);if(o)sessionStorage.setItem('flore_o',o[1])}catch(e){}</script>
<script src="/legal.js?v=%s" defer></script>
</body>
</html>
''' % version('legal.js', '20261229lg4')


def badge(niv, mot):
    if not niv:
        return ''
    return '<span class="gd-b gd-b-%s">%s %s</span>' % ('tout' if niv == 'tout' else 'opt', 'Tout' if niv == 'tout' else 'Options', mot)


def carte(x):
    logo = ('<img src="%s" alt="" loading="lazy" width="64" height="64">' % h(x['logo'])) if x['logo'] else '<b>%s</b>' % h(x['nom'][:1].upper())
    fam = dict(FAMILLES)[x['famille']]
    return ('<li class="gd-c" data-slug="%(s)s" data-famille="%(f)s" data-sg="%(sg)s" data-sl="%(sl)s" data-vegan="%(v)s" data-ville="%(vs)s">'
            '<a href="%(u)s"><span class="gd-c-logo"%(st)s>%(logo)s</span><span class="gd-c-t"><span class="gd-c-type">%(fl)s%(ville)s</span>'
            '<strong>%(nom)s</strong><span class="gd-c-act">%(act)s</span><span class="gd-c-b">%(b)s</span></span></a></li>') % {
        's': h(x['slug']), 'f': x['famille'], 'sg': x['sg'] or '', 'sl': x['sl'] or '', 'v': x['vegan'] or '', 'vs': h(x['ville_slug']),
        'u': h(x['fiche']), 'logo': logo, 'st': (' style="background:%s"' % h(x['couleur'])) if x['couleur'] and not x['logo'] else '',
        'fl': h(fam[:-1] if fam.endswith('s') else fam), 'ville': (', ' + h(x['ville'])) if x['ville'] else '',
        'nom': h(x['nom']), 'act': h(x['activite'] or x['texte']),
        'b': badge(x['sg'], 'sans gluten') + badge(x['sl'], 'sans lactose') + ('<span class="gd-b gd-b-v">Vegan</span>' if x['vegan'] == 'tout' else ''),
    }


def donnees_carte(L):
    return json.dumps([{k: x[k] for k in ('slug', 'nom', 'fiche', 'logo', 'couleur', 'activite', 'famille', 'ville', 'lat', 'lng', 'sg', 'sl', 'vegan', 'produits', 'adresse')}
                       for x in L], ensure_ascii=False).replace('</', '<\\/')


def corps_liste(L, titre_h1, intro, villes, ville_courante=None):
    n = len(L)
    filtres = '<div class="gd-filtres" role="group" aria-label="Filtrer"><button type="button" class="gd-f on" data-famille="">Tout</button>' + ''.join(
        '<button type="button" class="gd-f" data-famille="%s">%s</button>' % (k, l) for k, l in FAMILLES if any(x['famille'] == k for x in L)) + \
        '<span class="gd-sep" aria-hidden="true"></span><button type="button" class="gd-t" data-filtre="sg" aria-pressed="false">Tout sans gluten</button>' \
        '<button type="button" class="gd-t" data-filtre="sl" aria-pressed="false">Tout sans lactose</button>' \
        '<button type="button" class="gd-t" data-filtre="vegan" aria-pressed="false">Vegan</button></div>'
    h_ = '<main class="gd-main" id="carte">'
    h_ += '<section class="gd-tete bleu-affiche sur-nuit"><div class="gd-tete-in"><p class="gd-sur">%s</p><h1>%s</h1><p class="gd-intro">%s</p>' % (
        'Le Guide FLORE' if not ville_courante else '<a href="/guide/">Le Guide FLORE</a>, ' + h(ville_courante), titre_h1, intro)
    if n:
        h_ += ('<form class="gd-cherche" role="search" onsubmit="return false"><label class="gd-visuel-cache" for="gd-q">Rechercher</label>'
               '<input id="gd-q" type="search" placeholder="Un nom, une ville, un produit (pain, pizza, glace...)" autocomplete="off">'
               '<button type="button" class="gd-autour" id="gd-autour">Autour de moi</button></form>')
    h_ += '</div>' + DESSIN + '</section>'
    if not n:
        h_ += ('<section class="gd-vide"><div><h2>Les premières adresses arrivent bientôt</h2>'
               '<p>Elles apparaîtront ici avec l\'annonce des exposants.</p>'
               '<div class="gd-vide-act"><a class="btn btn-papier agir gd-btn" href="/">Découvrir le festival' + FLECHE + '</a>'
               + lien('/exposants/', 'Vous êtes une marque ? Exposer à FLORE') + '</div></div></section>')
        return typo(h_ + '</main>')
    h_ += filtres
    h_ += ('<div class="gd-split"><div class="gd-liste-z"><p class="gd-compte" id="gd-compte" aria-live="polite">%d adresse%s</p><ul class="gd-liste" id="gd-liste">%s</ul>'
           '<p class="gd-aucun" id="gd-aucun" hidden>Aucune adresse pour ces filtres.</p></div>'
           '<div class="gd-carte-z"><div id="gd-carte" class="gd-carte" role="region" aria-label="Carte des adresses"></div></div></div>'
           '<button type="button" class="gd-bascule" id="gd-bascule">Voir la carte</button>') % (n, 's' if n > 1 else '', ''.join(carte(x) for x in L))
    h_ += '<script type="application/json" id="gd-data">%s</script>' % donnees_carte(L)
    if villes:
        h_ += '<section class="gd-villes" id="villes"><h2>Par ville</h2><ul>' + ''.join(
            '<li><a href="/guide/%s/"%s>%s <span>%d</span></a></li>' % (s, ' aria-current="page"' if v == ville_courante else '', h(v), c) for s, v, c in villes) + '</ul></section>'
    return typo(h_ + '</main>')


def jsonld_liste(L, nom, url, description):
    return {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': nom, 'url': url, 'description': description, 'inLanguage': 'fr',
            'isPartOf': {'@type': 'WebSite', 'name': 'Le Guide FLORE', 'url': SITE + '/guide/'},
            'publisher': {'@type': 'Organization', 'name': 'FLORE Festival', 'url': SITE + '/'},
            'mainEntity': {'@type': 'ItemList', 'numberOfItems': len(L), 'itemListElement': [
                {'@type': 'ListItem', 'position': i + 1, 'url': SITE + x['fiche'], 'name': x['nom']} for i, x in enumerate(L)]}}


def ecrire(chemin, contenu):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    open(chemin, 'w', encoding='utf-8').write(contenu)


def maj_sitemap(urls):
    chemin = os.path.join(RACINE, 'sitemap.xml')
    s = open(chemin, encoding='utf-8').read()
    debut, fin = '<!-- GUIDE:debut -->', '<!-- GUIDE:fin -->'
    bloc = debut + ''.join('\n  <url>\n    <loc>%s%s</loc>\n    <changefreq>weekly</changefreq>\n    <priority>%s</priority>\n  </url>' % (SITE, u, p) for u, p in urls) + '\n  ' + fin
    if debut in s:
        s = re.sub(re.escape(debut) + r'.*?' + re.escape(fin), lambda m: bloc, s, flags=re.S)
    else:
        s = s.replace('</urlset>', '  ' + bloc + '\n</urlset>')
    open(chemin, 'w', encoding='utf-8').write(s)


def main():
    test = '--test' in sys.argv
    try:
        brut = json.load(open(SOURCE, encoding='utf-8'))
    except Exception:
        brut = []
    L = [entree(e) for e in brut if test or not e.get('test')]
    L.sort(key=lambda x: (x['ville'] or 'zzz', x['nom'].lower()))
    reel = [x for x in L if not x['test']]
    indexer = bool(reel) and not test
    comptes = {}
    for x in L:
        if x['ville_slug']:
            comptes.setdefault(x['ville_slug'], [x['ville'], 0])[1] += 1
    villes = sorted([(s, v, c) for s, (v, c) in comptes.items()], key=lambda t: (-t[2], t[1]))

    titre = 'Sans gluten et sans lactose : restaurants, artisans et marques | Le Guide FLORE'
    desc = ('La carte des adresses et des marques sans gluten : restaurants, boulangeries, épiceries, artisans. '
            'Chaque fiche détaille les produits, leurs compositions et leurs allergènes, dont le lactose.')
    intro = 'Restaurants, artisans, épiceries et marques, avec le détail de chaque produit et de ses allergènes.'
    page = entete(titre, desc, SITE + '/guide/', indexer, jsonld_liste(reel if not test else L, 'Le Guide FLORE', SITE + '/guide/', desc), bool(L)) + \
        corps_liste(L, 'Les bonnes adresses <span class="gd-hl">sans gluten</span>', intro, villes) + pied(bool(L))
    ecrire(os.path.join(GUIDE, 'index.html'), page)

    # Pages par ville (les anciennes pages de ville générées qui n'ont plus d'adresse sont retirées)
    gardes = set()
    for s, v, c in villes:
        if not s:
            continue
        gardes.add(s)
        LV = [x for x in L if x['ville_slug'] == s]
        t = 'Sans gluten et sans lactose à %s : adresses et produits | Le Guide FLORE' % v
        d = '%d adresse%s sans gluten et sans lactose à %s : restaurants, artisans, épiceries et marques, avec leurs produits et leurs allergènes.' % (c, 's' if c > 1 else '', v)
        page = entete(t, d, SITE + '/guide/%s/' % s, indexer, jsonld_liste(LV, t, SITE + '/guide/%s/' % s, d)) + \
            corps_liste(LV, 'Sans gluten et sans lactose <span class="gd-hl">à %s</span>' % h(v), 'Les adresses et les marques de %s, avec le détail de chaque produit et de ses allergènes.' % h(v), villes, v) + pied()
        ecrire(os.path.join(GUIDE, s, 'index.html'), page)
        open(os.path.join(GUIDE, s, MARQUE), 'w').write('')
    for nom in os.listdir(GUIDE):
        d = os.path.join(GUIDE, nom)
        if os.path.isdir(d) and nom not in gardes and os.path.exists(os.path.join(d, MARQUE)):
            shutil.rmtree(d)
            print('page de ville retirée :', nom)
    if not test:
        maj_sitemap(([('/guide/', '0.8')] if reel else []) + [('/guide/%s/' % s, '0.6') for s, v, c in villes if s])
    print('Guide :', len(L), 'adresse(s),', len(villes), 'ville(s)', '(test, noindex)' if test else '')


if __name__ == '__main__':
    main()
