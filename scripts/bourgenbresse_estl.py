#!/usr/bin/env python3
"""Génère /bourgenbresse/estl/ à partir de /bourgenbresse/ (une seule page à entretenir).

La page détecte elle-même l'adresse /bourgenbresse/estl/ et affiche le premier écran ESTL.
À relancer après chaque modification de bourgenbresse/index.html :
    python3 scripts/bourgenbresse_estl.py

Garde-fou : si la page ESTL contient une correction faite à la main, que ce script ne sait pas refaire,
il s'arrête, montre les lignes et n'écrit rien. Il faut alors ajouter la correction ici (liste PROVENANCE
ou SOIR), ou relancer avec --forcer pour l'effacer en connaissance de cause.
"""
import difflib
import hashlib
import re
import subprocess
import sys
from pathlib import Path

racine = Path(__file__).resolve().parent.parent
source = racine / "bourgenbresse" / "index.html"
cible = racine / "bourgenbresse" / "estl" / "index.html"

entete = "<!-- COPIE GÉNÉRÉE par scripts/bourgenbresse_estl.py : ne pas modifier, modifier bourgenbresse/index.html -->\n"
# Page ESTL : module Weezevent filtré « ESTL Soirée » (créé le 19/12/2026), seulement les billets Soirée
# (Soirée, Enfant Soirée, Bambin Soirée) : la pub promet ESTL en concert, le billet d'appel est le Soirée.
COMPLET = "https://widget.weezevent.com/ticket/E2235763/?code=15099&amp;locale=fr-FR&amp;width_auto=1&amp;color_primary=0C5D8E&amp;o=bourgenbresse-estl"
SOIREE = "https://widget.weezevent.com/ticket/eb4c113b-6f2e-48d4-b655-b1654a6d99ed?id_evenement=2235763&amp;locale=fr-FR&amp;code=15099&amp;width_auto=1&amp;color_primary=0C5D8E&amp;o=bourgenbresse-estl"
# Page ESTL : la pub vend le Billet Soirée, donc partout les horaires de la soirée (18h → 22h), jamais 11h → 22h
# (remarque de Morgan du 19/12/2026). La page affiche /bourgenbresse/ garde la journée.
SOIR = [
    ('<title>FLORE · Le nouveau festival pop de l\'Ain · Samedi 17 avril 2027, Bourg-en-Bresse</title>',
     '<title>ESTL en concert à Bourg-en-Bresse · Samedi 17 avril 2027, 18h → 22h · FLORE</title>'),
    ('ESTL, Kristina Moe Hals, Lily, MARGO, RAYANN. Une journée de concerts, food court et bars, de 11 h à 22 h, le samedi 17 avril 2027 à Ainterexpo, Bourg-en-Bresse.',
     'ESTL en concert le samedi 17 avril 2027 à Ainterexpo, Bourg-en-Bresse. Billet Soirée de 18h à 22h : concerts, cuisine et bars sans gluten et sans lactose.'),
    ('Bourg-en-Bresse</span>, <span class="tenu">de 11h à 22h.</span>', 'Bourg-en-Bresse</span>, <span class="tenu">de 18h à 22h.</span>'),
    # Transparence (Morgan, 19/12/2026) : ESTL joue dans le cadre du FLORE Festival, en fin de soirée (après 18h,
    # en clôture ou presque), heure exacte pas encore fixée. On ne promet rien d'autre sur le Billet Soirée.
    ('<h2>Une journée de&nbsp;concerts pop</h2>',
     '<h2>Une journée de&nbsp;concerts pop</h2>\n      <p class="chapo">En fin de soirée, place à ESTL, en piano-voix sur la Scène Schär. Les autres artistes jouent entre 11h et 22h, horaires à venir&nbsp;: pour tous les voir, prends le Pass Journée.</p>'),
    # Idée de Morgan (20/12/2026) : une porte vers tout le festival, plus bas que le billet Soirée
    ('<section class="bande lisse bb-sec bb-lieu" id="lieu">',
     '<section class="bande lisse bb-tout" style="--fond:var(--ciel)">\n  <div class="wrap bb-porte">\n    <div><h2>Envie de&nbsp;découvrir tout le&nbsp;festival ?</h2>\n    <p class="chapo">Tous les artistes, toute la journée, avec le Pass Journée.</p></div>\n    <a class="btn btn-papier" href="/bourgenbresse/">Découvrir le festival</a>\n  </div>\n</section>\n\n<section class="bande lisse bb-sec bb-lieu" id="lieu">'),
    # Bouton qui suit en bas : le prix, comme sur les billetteries (Dice, Shotgun), 20/12/2026
    ('id="bbCtaFlottant" data-open-drawer>Réserver ma place <svg', 'id="bbCtaFlottant" data-open-drawer>Prendre mon billet, 19,99 € <svg'),
    ('<p class="chapo">11 heures de festival, un seul billet.</p>', '<p class="chapo">Ta soirée, de 18h à 22h.</p>'),
    ('<h3>Les concerts</h3><p class="lecture">De la pop et de la chanson toute la journée, sur la Scène Schär.</p>',
     '<h3>Les concerts</h3><p class="lecture">De la pop et de la chanson jusqu\'à 22h, sur la Scène Schär.</p>'),
    ('<span class="h info">11h</span>', '<span class="h info">18h</span>'),
    ('<strong>Les billets</strong>Pass Journée, de 11h à 22h : 35&nbsp;€, ou 29,99&nbsp;€ la place à deux. Pass Soirée, dès 18h : 19,99&nbsp;€. Prix par personne, hors frais de service.',
     '<strong>Ton billet</strong>Billet Soirée, de 18h à 22h.'),
    ('Samedi 17 avril 2027, 11h à 22h', 'Samedi 17 avril 2027, 18h à 22h'),
]
# Le premier écran ESTL depuis le 26/12/2026 : sa vraie photo entière, posée à droite, avec son style (assets/artiste-bourg.css).
# Chaque version ne charge que ses images : ici la photo d'ESTL tout de suite, les cinq artistes jamais.
IMAGES = [
    ('<link rel="stylesheet" href="/assets/pieces.css?v={v}">\n', ''),
    ('<link rel="stylesheet" href="/assets/bourgenbresse.css?v={v}">\n',
     '<link rel="stylesheet" href="/assets/bourgenbresse.css?v={v}">\n<link rel="stylesheet" href="/assets/artiste-bourg.css?v={bourg}">\n'),
    ('        <img class="es-fleur" src="/assets/fait-main/photos/estl-720.webp" alt="Portrait d\'ESTL" width="720" height="900" loading="lazy">\n'
     '        <h1 class="geant">ESTL</h1>\n        <p class="es-fest info">au FLORE Festival</p>\n',
     '        <figure class="es-photo"><img src="/assets/fait-main/photos/estl-entier-900.webp" srcset="/assets/fait-main/photos/estl-entier-600.webp 600w, '
     '/assets/fait-main/photos/estl-entier-900.webp 900w, /assets/fait-main/photos/estl-entier-1300.webp 1300w, /assets/fait-main/photos/estl-entier-1900.webp 1900w" '
     'sizes="(max-width:900px) 50vw, 44vw" alt="Portrait d\'ESTL" width="900" height="1260" fetchpriority="high"><figcaption class="note art-credit">Photo © Clara Ruby</figcaption></figure>\n'
     '        <div class="es-tetiere"><h1 class="geant">ESTL</h1>\n        <p class="es-fest info">au FLORE Festival</p></div>\n'),
    ('    <div class="bb-estl">\n      <img data-src="/artistes/estl/photo.webp" data-srcset="/assets/fait-main/photos/estl-720.webp 720w, /artistes/estl/photo.webp 1000w" '
     'data-sizes="(max-width:900px) 240px, 560px" alt="ESTL" width="800" height="1000">\n', '    <div class="bb-estl seule">\n'),
    # « Lily » en minuscules : ici c'est assets/artiste-bourg.css qui s'en charge, d'après data-artiste
    ("""<strong class="info' + (a.slug === 'lily' ? ' lily' : '') + '">'""", """<strong class="info">'"""),
]
# Origine de la visite (?o=meta-estl, 25/12/2026) : la page ESTL garde son propre nom dans Weezevent (bourg-estl-…).
# Sans ces deux lignes, les ventes venues des pubs ESTL perdent leur origine.
PROVENANCE = [
    ("(?o=meta-estl donne bourg-meta-estl)", "(?o=meta-estl donne bourg-estl-meta-estl)"),
    ("v.replace(/([?&]o=)bourgenbresse$/, '$1' + ('bourg-' + venu)",
     "v.replace(/([?&]o=)bourgenbresse-estl$/, '$1' + ('bourg-estl-' + venu)"),
]


def style(html, fichier):
    """Numéro de version d'un style, tel que la page l'appelle ; s'il n'y est pas, l'empreinte du fichier."""
    m = re.search(re.escape(fichier) + r"\?v=([\w.-]+)", html)
    return m.group(1) if m else hashlib.sha1((racine / fichier[1:]).read_bytes()).hexdigest()[:9]


def generer(html):
    """La page ESTL tirée du texte de /bourgenbresse/."""
    # Provenance des ventes dans Weezevent (colonne « Origine Marketing » de l'export) :
    # bourgenbresse pour la page affiche, bourgenbresse-estl pour la page ESTL.
    assert html.count("o=bourgenbresse\"") == 2, "marqueur de provenance introuvable dans le widget"
    html = html.replace("o=bourgenbresse\"", "o=bourgenbresse-estl\"")
    assert html.count(COMPLET) == 2, "widget de billetterie introuvable"
    html = html.replace(COMPLET, SOIREE)
    for avant, apres in PROVENANCE:
        assert html.count(avant) == 1, "origine des ventes introuvable : " + avant[:60]
        html = html.replace(avant, apres)
    for avant, apres in SOIR:
        assert html.count(avant) == 1, "texte horaire introuvable : " + avant[:60]
        html = html.replace(avant, apres)
    for avant, apres in IMAGES:
        v = style(html, "/assets/pieces.css" if "pieces.css" in avant else "/assets/bourgenbresse.css")
        avant, apres = avant.replace("{v}", v), apres.replace("{v}", v).replace("{bourg}", style("", "/assets/artiste-bourg.css"))
        assert html.count(avant) == 1, "image ou style introuvable : " + avant[:90]
        html = html.replace(avant, apres)
    debut, fin = html.index('<div class="cinq">'), html.index('<div class="h-estl">')
    html = html[:debut] + html[debut:fin].replace("<img ", '<img loading="lazy" ') + html[fin:]
    return html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + entete, 1)


def version_git(chemin):
    r = subprocess.run(["git", "-C", str(racine), "show", "HEAD:" + chemin.relative_to(racine).as_posix()], capture_output=True)
    return r.stdout.decode("utf-8") if r.returncode == 0 else None


nouvelle = generer(source.read_text(encoding="utf-8"))
if cible.exists() and "--forcer" not in sys.argv:
    actuelle = cible.read_text(encoding="utf-8")
    # La page actuelle doit venir de ce script : à partir de la source d'aujourd'hui, ou de la dernière enregistrée
    ancienne = version_git(source)
    try:
        attendue = generer(ancienne) if ancienne else nouvelle
    except AssertionError:
        attendue = nouvelle
    if actuelle not in (nouvelle, attendue):
        print("ARRÊT, rien n'est écrit : la page ESTL contient des lignes que ce script effacerait.\n")
        for ligne in difflib.unified_diff(attendue.splitlines(), actuelle.splitlines(), "ce que le script ferait", "la page actuelle", lineterm="", n=0):
            print(ligne[:260])
        sys.exit(1)
cible.parent.mkdir(exist_ok=True)
cible.write_text(nouvelle, encoding="utf-8")
print("Généré :", cible.relative_to(racine))
