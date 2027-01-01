#!/usr/bin/env python3
"""Génère les pièces du kit CSE, offre Soirée ESTL (page /cse-r7k4/) depuis leurs modèles HTML, avec le serveur local du site (port 8792).

    python3 scripts/cse_kit.py

Sorties dans cse-r7k4/kit/ :
  affiche-cse-estl-flore-festival.pdf          A4, pour le panneau du CSE (modèle scripts/cse_kit/affichette.html)
  affiche-cse-estl-flore-festival-apercu.png   vignette de la page /cse-r7k4/
  visuel-intranet-cse-flore-festival.png     1200 × 628, intranet, newsletter, aperçu des liens (scripts/cse_kit/visuel.html)
Tout visuel produit ici est montré à Morgan et validé avant usage (BAT).
"""
raise SystemExit("Ancien style, remplacé le 02/01/2027 : le kit CSE se fabrique avec nouveau-style-2027/documents/sources/rendre.py affiche visuel, puis se copie dans cse-r7k4/kit/.")
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / "cse-r7k4" / "kit"
BASE = "http://127.0.0.1:8792"


async def main():
    SORTIE.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        nav = await p.chromium.launch()

        # Affichette A4 : PDF vectoriel + aperçu
        page = await nav.new_page(viewport={"width": 794, "height": 1123}, device_scale_factor=2)
        await page.goto(BASE + "/scripts/cse_kit/affichette.html", wait_until="networkidle")
        await page.wait_for_timeout(600)
        await page.pdf(path=str(SORTIE / "affiche-cse-estl-flore-festival.pdf"), format="A4", print_background=True,
                       margin={"top": "0", "right": "0", "bottom": "0", "left": "0"})
        await page.screenshot(path=str(SORTIE / "affiche-cse-estl-flore-festival-apercu.png"), clip={"x": 0, "y": 0, "width": 794, "height": 1123})
        await page.close()

        # Visuel intranet 1200 × 628
        page = await nav.new_page(viewport={"width": 1200, "height": 628}, device_scale_factor=1)
        await page.goto(BASE + "/scripts/cse_kit/visuel.html", wait_until="networkidle")
        await page.wait_for_timeout(600)
        await page.screenshot(path=str(SORTIE / "visuel-intranet-cse-flore-festival.png"), clip={"x": 0, "y": 0, "width": 1200, "height": 628})
        await page.close()

        await nav.close()

    # Aperçus allégés pour la page (vignettes de 472 px de large)
    from PIL import Image
    for nom in ("affiche-cse-estl-flore-festival-apercu.png",):
        im = Image.open(SORTIE / nom).convert("RGB")
        im.thumbnail((472, 668))
        im.save(SORTIE / nom, optimize=True)
    for f in sorted(SORTIE.iterdir()):
        print(f.relative_to(RACINE), f.stat().st_size // 1024, "Ko")


asyncio.run(main())
