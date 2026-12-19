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
cible.write_text(html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + entete, 1), encoding="utf-8")
print("Généré :", cible.relative_to(racine))
