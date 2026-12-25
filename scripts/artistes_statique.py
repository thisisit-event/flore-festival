#!/usr/bin/env python3
"""Écrit dans le HTML de chaque fiche /artistes/<slug>/ ce que la page affichait seulement avec JavaScript.

Pourquoi : Google exécute JavaScript avec du retard, et la plupart des assistants (ChatGPT, Perplexity…)
ne l'exécutent pas. Sans ce script, ils lisent « Nom de l'artiste » à la place d'ESTL.
Source unique : assets/data/artistes.json. À relancer après chaque modification de ce fichier :
    python3 scripts/artistes_statique.py
La page garde son JavaScript, qui réécrit les mêmes contenus : rien ne change à l'écran.
"""
import html
import json
import re
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SITE = "https://flore-festival.fr"
LEGERES = {
    "/assets/artistes/estl-flore-festival.jpg": "/artistes/estl/photo.webp",
    "/assets/artistes/lily-flore-festival.jpg": "/artistes/lily/photo.webp",
}
# Une phrase par artiste, tirée de sa bio publiée ; les autres champs viennent du JSON.
DESCRIPTIONS = {
    "estl": "ESTL en concert au FLORE Festival, samedi 17 avril 2027 à Ainterexpo, Bourg-en-Bresse (Ain). Portrait, clip, écoute et billets.",
    "kristina-moe-hals": "Kristina Moe Hals, chanteuse pop norvégienne, donne sa première date en France au FLORE Festival, samedi 17 avril 2027 à Bourg-en-Bresse (Ain).",
    "rayann": "RAYANN, auteur-compositeur-interprète, en concert au FLORE Festival, samedi 17 avril 2027 à Ainterexpo, Bourg-en-Bresse (Ain). Portrait, vidéo et billets.",
    "margo": "MARGO, autrice-compositrice-interprète, en concert au FLORE Festival, samedi 17 avril 2027 à Ainterexpo, Bourg-en-Bresse (Ain). Portrait, vidéo et billets.",
    "lily": "Lily, autrice-compositrice-interprète, en concert au FLORE Festival, samedi 17 avril 2027 à Ainterexpo, Bourg-en-Bresse (Ain). Portrait, clip et billets.",
}
LIENS = [
    ("website_url", "🌐 Site officiel"), ("instagram_url", "📷 Suivre sur Instagram"),
    ("tiktok_url", "🎬 Suivre sur TikTok"), ("deezer_url", "🎵 Écouter sur Deezer"),
    ("apple_music_url", "🎵 Écouter sur Apple Music"), ("linktree_url", "🔗 Tous ses liens"),
]
e = html.escape


def riche(texte):
    """*titre* devient <em>titre</em>, comme le fait la page."""
    return "".join(f"<em>{e(m, False)}</em>" if i % 2 else e(m, False) for i, m in enumerate(texte.split("*")) if m)


def remplacer(motif, neuf, page, nom, drapeaux=re.S):
    page, n = re.subn(motif, lambda _: neuf, page, count=1, flags=drapeaux)
    assert n == 1, f"repère introuvable : {nom}"
    return page


def donnees(a, url, image):
    lieu = {"@type": "Place", "name": "Ainterexpo",
            "address": {"@type": "PostalAddress", "streetAddress": "25 avenue du Maréchal Juin",
                        "addressLocality": "Bourg-en-Bresse", "postalCode": "01000", "addressCountry": "FR"}}
    memes = [a[k] for k, _ in LIENS if a.get(k)] + ([a["spotify_url"]] if a.get("spotify_url") else [])
    return {"@context": "https://schema.org", "@graph": [
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Accueil", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Programme", "item": SITE + "/programme/"},
            {"@type": "ListItem", "position": 3, "name": a["nom"], "item": url}]},
        {"@type": "MusicEvent", "@id": url + "#concert", "name": f"{a['nom']} en concert au FLORE Festival",
         "description": DESCRIPTIONS[a["slug"]], "url": url, "image": [image],
         # Heure de passage non fixée : la date seule, jamais une heure inventée.
         "startDate": "2027-04-17", "endDate": "2027-04-17",
         "eventStatus": "https://schema.org/EventScheduled",
         "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
         "location": lieu,
         "organizer": {"@type": "Organization", "name": "MG Entertainment", "url": SITE + "/"},
         "performer": {"@type": "MusicGroup", "name": a["nom"], "url": url, "image": image,
                       "genre": a.get("genres", []), "sameAs": memes},
         "offers": {"@type": "Offer", "name": "Pass Journée", "description": "Accès de 11h à 22h, tous les concerts compris",
                    "price": "35.00", "priceCurrency": "EUR", "availability": "https://schema.org/InStock",
                    "validFrom": "2026-12-05T10:00:00+01:00", "url": SITE + "/#billetterie"},
         "superEvent": {"@type": "Festival", "@id": SITE + "/#event", "name": "FLORE Festival 2027",
                        "startDate": "2027-04-17T11:00:00+02:00", "endDate": "2027-04-17T22:00:00+02:00",
                        "url": SITE + "/", "location": lieu}},
    ]}


def fiche(a, tous):
    chemin = RACINE / "artistes" / a["slug"] / "index.html"
    s = chemin.read_text(encoding="utf-8")
    nom, url = a["nom"], f"{SITE}/artistes/{a['slug']}/"
    de = "d'" if nom[0] in "AEIOUY" else "de "
    titre = f"{nom} en concert à Bourg-en-Bresse le 17 avril 2027 · FLORE Festival"
    photo = LEGERES.get(a["photo_url"], a["photo_url"])
    image = photo if photo.startswith("http") else SITE + photo

    # En-tête : titre, description, données structurées
    s = remplacer(r"<title>.*?</title>", f"<title>{e(titre, False)}</title>", s, "title")
    s = remplacer(r'<meta name="description" content=".*?">', f'<meta name="description" content="{e(DESCRIPTIONS[a["slug"]])}">', s, "description")
    s = re.sub(r'<meta name="robots"[^>]*>\n', "", s)
    s = re.sub(r"<!-- donnees:debut -->.*?<!-- donnees:fin -->\n", "", s, flags=re.S)
    ld = json.dumps(donnees(a, url, image), ensure_ascii=False, indent=1)
    s = s.replace('<link rel="canonical"', '<meta name="robots" content="index, follow, max-image-preview:large">\n<link rel="canonical"', 1)
    s = s.replace("</head>", f'<!-- donnees:debut -->\n<script type="application/ld+json">\n{ld}\n</script>\n<!-- donnees:fin -->\n</head>', 1)

    # Corps : ce que JavaScript écrivait seul
    s = remplacer(r'(?<=id="art-nom">).*?(?=</h1>)', e(nom, False).replace(" ", "<br>", 1), s, "nom")
    s = remplacer(r'(?<=id="art-tags">).*?(?=</div>)', "".join(f'<span class="artist-tag">{e(g, False)}</span>' for g in a.get("genres", [])), s, "genres")
    s = remplacer(r'(?<=id="art-heure-scene">).*?(?=</span>)', f"{e(a['heure'], False)} · {e(a['scene'], False)}", s, "heure")
    s = remplacer(r'(?<=id="art-titre-bio">).*?(?=</h2>)', f"{e(nom, False)} à FLORE", s, "titre bio")
    credit = f'<span class="artist-photo-credit">Photo © {e(a["photo_credit"], False)}</span>' if a.get("photo_credit") else ""
    s = remplacer(r'(<div class="artist-photo-frame" id="art-photo-frame"[^>]*>).*?</div>\n    </div>\n  </div>\n</header>',
                  '<div class="artist-photo-frame" id="art-photo-frame" data-aos="fade-up" data-aos-delay="100">'
                  f'<img src="{e(photo)}" alt="Portrait {de}{e(nom)}" fetchpriority="high">{credit}</div>\n    </div>\n  </div>\n</header>', s, "photo")
    bio = a.get("bio", [])
    corps = f"<p>{riche(bio[0])}</p>" if bio else ""
    if len(bio) > 1:
        corps += '<details class="bio-more"><summary>Voir plus</summary>' + "".join(f"<p>{riche(p)}</p>" for p in bio[1:]) + "</details>"
    s = remplacer(r'<div id="art-bio">.*?</div>', f'<div id="art-bio">{corps}</div>', s, "bio")
    if a.get("coup_de_coeur"):
        s = remplacer(r'(?<=id="art-quote">).*?(?=</span>)', e(a["coup_de_coeur"], False), s, "coup de coeur")
    lecteur = f'<a href="{e(a["spotify_url"])}" target="_blank" rel="noopener" class="artist-link">Écouter {e(nom, False)} sur Spotify</a>' if a.get("spotify_url") else ""
    s = remplacer(r'<div id="spotify-embed-wrap">.*?</div>\n\n    <div class="artist-bio-kicker"', f'<div id="spotify-embed-wrap">{lecteur}</div>\n\n    <div class="artist-bio-kicker"', s, "spotify")
    liens = "".join(f'<a href="{e(a[k])}" target="_blank" rel="noopener" class="artist-link">{t}</a>' for k, t in LIENS if a.get(k))
    s = remplacer(r'(?<=id="art-links">).*?(?=</div>)', liens, s, "liens")
    autres = [f'<a class="autre" href="/artistes/{x["slug"]}/">{e(x["nom"], False)}</a>' for x in tous if x["slug"] != a["slug"]]
    s = remplacer(r"(?<=<h3>D'autres artistes à découvrir</h3>\n      <p>).*?(?=</p>)", ", ".join(autres[:-1]) + " et " + autres[-1] + ".", s, "autres artistes")
    chemin.write_text(s, encoding="utf-8")
    print("Écrit :", chemin.relative_to(RACINE))


if __name__ == "__main__":
    artistes = json.loads((RACINE / "assets/data/artistes.json").read_text(encoding="utf-8"))
    for artiste in artistes:
        fiche(artiste, artistes)
