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
cible.write_text(html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + entete, 1), encoding="utf-8")
print("Généré :", cible.relative_to(racine))
