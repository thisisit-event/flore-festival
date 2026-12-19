#!/usr/bin/env python3
"""Génère /bourgenbresse/estl/ à partir de /bourgenbresse/ (une seule page à entretenir).

La page détecte elle-même l'adresse /bourgenbresse/estl/ et affiche le premier écran ESTL.
À relancer après chaque modification de bourgenbresse/index.html :
    python3 scripts/bourgenbresse_estl.py
"""
from pathlib import Path

racine = Path(__file__).resolve().parent.parent
source = racine / "bourgenbresse" / "index.html"
cible = racine / "bourgenbresse" / "estl" / "index.html"

html = source.read_text(encoding="utf-8")
entete = "<!-- COPIE GÉNÉRÉE par scripts/bourgenbresse_estl.py : ne pas modifier, modifier bourgenbresse/index.html -->\n"
cible.parent.mkdir(exist_ok=True)
# Provenance des ventes dans Weezevent (colonne « Origine Marketing » de l'export) :
# bourgenbresse pour la page affiche, bourgenbresse-estl pour la page ESTL.
assert html.count("o=bourgenbresse\"") == 2, "marqueur de provenance introuvable dans le widget"
html = html.replace("o=bourgenbresse\"", "o=bourgenbresse-estl\"")
# Page ESTL : module Weezevent filtré « ESTL Soirée » (créé le 19/12/2026), seulement les billets Soirée
# (Soirée, Enfant Soirée, Bambin Soirée) : la pub promet ESTL en concert, le billet d'appel est le Soirée.
COMPLET = "https://widget.weezevent.com/ticket/E2235763/?code=15099&amp;locale=fr-FR&amp;width_auto=1&amp;color_primary=0032FA&amp;o=bourgenbresse-estl"
SOIREE = "https://widget.weezevent.com/ticket/eb4c113b-6f2e-48d4-b655-b1654a6d99ed?id_evenement=2235763&amp;locale=fr-FR&amp;code=15099&amp;width_auto=1&amp;color_primary=0032FA&amp;o=bourgenbresse-estl"
assert html.count(COMPLET) == 2, "widget de billetterie introuvable"
html = html.replace(COMPLET, SOIREE)
# Page ESTL : la pub vend le Billet Soirée, donc partout les horaires de la soirée (18h → 22h), jamais 11h → 22h
# (remarque de Morgan du 19/12/2026). La page affiche /bourgenbresse/ garde la journée.
SOIR = [
    ('<title>FLORE · Le nouveau festival pop de l\'Ain · Samedi 17 avril 2027, Bourg-en-Bresse</title>',
     '<title>ESTL en concert à Bourg-en-Bresse · Samedi 17 avril 2027, 18h → 22h · FLORE</title>'),
    ('ESTL, Kristina Moe Hals, Lily, MARGO, RAYANN. Une journée de concerts, food court et bars, de 11 h à 22 h, le samedi 17 avril 2027 à Ainterexpo, Bourg-en-Bresse.',
     'ESTL en concert le samedi 17 avril 2027 à Ainterexpo, Bourg-en-Bresse. Billet Soirée de 18h à 22h : concerts, cuisine et bars sans gluten et sans lactose.'),
    ('<strong>Samedi 17 avril 2027</strong>, de 11h à 22h<br>', '<strong>Samedi 17 avril 2027</strong>, de 18h à 22h<br>'),
    # Transparence (Morgan, 19/12/2026) : ESTL joue dans le cadre du FLORE Festival, en fin de soirée (après 18h,
    # en clôture ou presque), heure exacte pas encore fixée. On ne promet rien d'autre sur le Billet Soirée.
    ('<h2>Une journée de concerts pop</h2>',
     '<h2>Une journée de concerts pop</h2>\n      <p>En fin de soirée, place à ESTL, en piano-voix sur la Scène Schär.</p>'),
    # Idée de Morgan (20/12/2026) : une porte vers tout le festival, plus bas que le billet Soirée
    ('<section class="bb-sec bb-lieu" id="lieu">',
     '<section class="bb-noel bb-tout">\n  <div class="wrap">\n    <div class="bb-billet">\n      <div>\n        <h2>Envie de découvrir tout le festival ?</h2>\n        <p>Tous les artistes, toute la journée, avec le Pass Journée.</p>\n      </div>\n      <div class="talon"><a class="btn" href="/bourgenbresse/">Découvrir le festival</a></div>\n    </div>\n  </div>\n</section>\n\n<section class="bb-sec bb-lieu" id="lieu">'),
    # Bouton qui suit en bas : le prix, comme sur les billetteries (Dice, Shotgun), 20/12/2026
    ('id="bbCtaFlottant" data-open-drawer>Réserver ma place <svg', 'id="bbCtaFlottant" data-open-drawer>Prendre mon billet, 19,99 € <svg'),
    ('<p>11 heures de festival, un seul billet.</p>', '<p>Ta soirée, de 18h à 22h.</p>'),
    ('<h3>Les concerts</h3><p>De la pop et de la chanson toute la journée, sur la Scène Schär.</p>',
     '<h3>Les concerts</h3><p>De la pop et de la chanson jusqu\'à 22h, sur la Scène Schär.</p>'),
    ('<div class="bb-heures" aria-label="De 11 h à 22 h">', '<div class="bb-heures" aria-label="De 18 h à 22 h">'),
    ('<span class="h">11h<svg', '<span class="h">18h<svg'),
    ('<strong>Deux billets</strong>Pass Journée de 11h à 22h, ou Pass Soirée dès 18h.',
     '<strong>Ton billet</strong>Billet Soirée, de 18h à 22h.'),
    ('Samedi 17 avril 2027 <span>/</span> 11h → 22h', 'Samedi 17 avril 2027 <span>/</span> 18h → 22h'),
]
for avant, apres in SOIR:
    assert html.count(avant) == 1, "texte horaire introuvable : " + avant[:60]
    html = html.replace(avant, apres)
cible.write_text(html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + entete, 1), encoding="utf-8")
print("Généré :", cible.relative_to(racine))
