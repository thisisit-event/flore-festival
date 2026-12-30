#!/usr/bin/env python3
"""Écrit les fiches /artistes/<slug>/ en entier, à partir de deux sources :
    assets/data/artistes.json      les contenus (biographies mot pour mot, liens, vidéos)
    scripts/artiste_gabarit.html   la mise en page
À relancer après chaque modification de l'une ou de l'autre :
    python3 scripts/artistes_statique.py
Tout est dans le HTML : Google et les assistants lisent la page sans exécuter de JavaScript.
Le petit script assets/artiste.js ne fait que réagir aux clics (écouter, regarder, partager).

Nouvel artiste : l'ajouter à artistes.json, puis ici une ligne dans DESCRIPTIONS et une dans PARTAGE. Sa page se crée seule.
Sa photo entière va dans assets/fait-main/photos/, sa couleur dans assets/artiste.css (.c-<slug>).
« Scène Schär » est écrite trois fois par fiche (partage, au-dessus du nom, horaire) : nom exact, contrôlé avant l'écriture.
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
# Images de partage (Facebook, WhatsApp) : adresse, largeur, hauteur ; en quatrième, une phrase de partage propre à l'artiste.
PARTAGE = {
    "estl": ("https://flore-festival.fr/assets/artistes/estl-flore-festival.jpg", 1600, 2000, "À l'affiche de FLORE Festival, en concert"),
    "kristina-moe-hals": ("https://enjoylife.b-cdn.net/Flore/Images%20/Artistes/KRISTINA-MOE-HALS-FLORE-FESTIVAL.jpg", 5002, 7499),
    "rayann": ("https://enjoylife.b-cdn.net/Flore/Images%20/Artistes/RAYANN-FLORE-FESTIVAL.jpg", 4000, 6000),
    "margo": ("https://enjoylife.b-cdn.net/Flore/Images%20/Artistes/MARGO-FLORE-FESTIVAL.jpg", 2513, 3770),
    "lily": ("https://flore-festival.fr/assets/artistes/lily-flore-festival.jpg", 1600, 2000),
}
# Couleurs et tailles du nom : assets/artiste.css, classes .c-<slug>. Photos entières : assets/fait-main/photos/<slug>-entier-600, 900, 1300, 1900.webp
A_DROITE = {"kristina-moe-hals", "margo"}  # la photo est à droite : son mur est uni du côté gauche, et MARGO regarde son nom
SOMBRES = {"estl", "kristina-moe-hals"}  # menu et textes blancs
THEMES = {"estl": "#0F6499", "kristina-moe-hals": "#1278E5", "rayann": "#D3945E", "margo": "#E2DFD2", "lily": "#BEBAA7"}
# Crédit de la photo, quand il n'est pas dans artistes.json
CREDITS = {"kristina-moe-hals": "Golden Productions"}
# Largeur et hauteur de la photo en tête de page, puis sur le mur des autres artistes
MESURES = {"": ('width="900" height="1350"', 'width="600" height="900"'), "estl": ('width="1100" height="1736"', 'width="725" height="1144"')}
SIGNES = "/assets/fait-main/signes.svg"
FLECHE = f'<svg class="d fleche" aria-hidden="true"><use href="{SIGNES}#fleche"/></svg>'
PLUS = f'<svg class="d plus" aria-hidden="true"><use href="{SIGNES}#plus"/></svg>'
LECTURE = '<svg class="lire" viewBox="0 0 60 60" aria-hidden="true"><path d="M17 9C31 15 43 22 53 30 42 37 30 45 17 51 15 38 15 23 17 9Z"/></svg>'
e = html.escape


def sans_emoji(t):
    """Les libellés de LIENS commencent par un pictogramme : la nouvelle mise en page n'affiche que les mots."""
    return t.split(" ", 1)[1]


def youtube(url):
    m = re.search(r"(?:youtu\.be/|v=|embed/|shorts/)([A-Za-z0-9_-]{11})", url or "")
    return m.group(1) if m else None


def entiere(slug, tailles, tard=False):
    """La vraie photo entière, avec son vrai fond. data-src : sous le premier écran, assets/artiste.js ne demande l'image qu'à l'approche.
    ESTL : photo resserrée sur elle, fond bleu FLORE (photos/estl-serre-725, 1100, 1450.webp)."""
    if slug == "estl":
        b = "/assets/fait-main/photos/estl-serre-"
        if tard:
            return f'data-src="{b}725.webp" data-srcset="{b}725.webp 725w, {b}1100.webp 1100w" data-sizes="{tailles}"'
        return f'src="{b}1100.webp" srcset="{b}725.webp 725w, {b}1100.webp 1100w, {b}1450.webp 1450w" sizes="(max-width:599px) 134vw, (max-width:900px) 100vw, 50vw"'
    d, b = "data-" if tard else "", f"/assets/fait-main/photos/{slug}-entier-"
    jeu = ", ".join(f"{b}{w}.webp {w}w" for w in ((600, 900) if tard else (600, 900, 1300, 1900)))
    return f'{d}src="{b}900.webp" {d}srcset="{jeu}" {d}sizes="{tailles}"'


def nom_html(a):
    n = e(a["nom"], False)
    return lily(n) if a["slug"] == "lily" else n


def lily(texte):
    """« Lily » jamais en capitales, même dans la police des titres : le style .lily s'en charge."""
    return re.sub(r"\bLily\b", '<span class="lily">Lily</span>', texte)


def photo_de(a):
    return LEGERES.get(a["photo_url"], a["photo_url"])


def page(a, tous):
    """La fiche entière, depuis le gabarit."""
    slug, nom, url = a["slug"], a["nom"], f"{SITE}/artistes/{a['slug']}/"
    de = "d'" if nom[0] in "AEIOUY" else "de "
    photo = photo_de(a)
    image = photo if photo.startswith("http") else SITE + photo
    une = (a.get("a_la_une") or {}).get("fr", "")
    ou = "sur la Scène Schär, samedi 17 avril 2027 à Ainterexpo, Bourg-en-Bresse."
    bio = a.get("bio", [])
    dit = lily if slug == "lily" else (lambda t: t)
    corps = f"<p>{dit(riche(bio[0]))}</p>" if bio else ""
    if len(bio) > 1:
        corps += f'<details class="bio-more"><summary><span>Voir plus</span>{PLUS}</summary>' + "".join(f"<p>{dit(riche(p))}</p>" for p in bio[1:]) + "</details>"

    coeur = ""
    if a.get("coup_de_coeur"):
        coeur = f"""
<section class="bande lisse c-{slug}" id="coup-de-coeur">
  <div class="wrap">
    <blockquote class="art-coeur"><p class="info" id="art-quote">{dit(e(tenir(a["coup_de_coeur"]), False))}</p><footer class="texte">L'équipe FLORE</footer></blockquote>
  </div>
</section>
"""

    # Écouter : le lecteur Spotify ne se charge qu'au clic, il dépose ses propres traceurs
    ecouter = ""
    lien = lambda u, t: f'<a class="lien-main" href="{e(u)}" target="_blank" rel="noopener"><span>{e(t, False)}</span></a>'
    tous_liens = [(a[k], sans_emoji(t)) for k, t in LIENS if a.get(k)]
    ailleurs = [x for x in tous_liens if x[1].startswith("Écouter sur ")] if a.get("spotify_url") else []
    son = f'\n      <p class="art-liens">{"".join(lien(*x) for x in ailleurs)}</p>' if ailleurs else ""
    sp = re.search(r"open\.spotify\.com/(artist|track|album|playlist)/([A-Za-z0-9]+)", a.get("spotify_url") or "")
    if sp:
        haut = 152 if sp.group(1) == "track" else 352
        ecouter = f"""
<section class="bande lisse sur-nuit" id="ecouter" style="--fond:var(--nuit)">
  <div class="wrap art-ecouter">
    <h2 id="listen-kicker">Écouter</h2>
    <div>
      <div id="spotify-embed-wrap" class="lecteur-son"><a class="btn btn-papier" href="{e(a["spotify_url"])}" target="_blank" rel="noopener" data-lecteur="https://open.spotify.com/embed/{sp.group(1)}/{sp.group(2)}?utm_source=generator" data-haut="{haut}" data-titre="Spotify {e(nom)}">{LECTURE}<span>Écouter {dit(e(nom))} <span class="tenu">sur Spotify</span></span></a>
        <p class="note">Le lecteur Spotify se charge au clic et peut déposer ses propres cookies.</p></div>{son}
    </div>
  </div>
</section>
"""

    # En vidéo : la vidéo principale, puis les autres ; ce qui n'est pas sur YouTube reste un lien
    cartes, autres_liens = [], []
    for v in ([{"url": a["youtube_url"]}] if a.get("youtube_url") else []) + a.get("videos_extra", []):
        ident, nom_v = youtube(v["url"]), v.get("label", "")
        if not ident:
            autres_liens.append((v["url"], nom_v))
            continue
        cartes.append(f'<figure class="cadre"><button type="button" data-lecteur="https://www.youtube-nocookie.com/embed/{ident}?autoplay=1" data-titre="{e(nom_v or "Vidéo")} {e(nom)}" aria-label="Lire la vidéo {e(nom_v)}{" " if nom_v else ""}{e(nom)}">'
                      f'<img data-src="https://i.ytimg.com/vi/{ident}/maxresdefault.jpg" data-srcset="https://i.ytimg.com/vi/{ident}/sddefault.jpg 640w, https://i.ytimg.com/vi/{ident}/maxresdefault.jpg 1280w" data-sizes="(max-width:900px) 210px, 900px" alt="" width="1280" height="720">{LECTURE}</button>'
                      + (f"<figcaption>{e(nom_v, False).replace(' · ', ', ')}</figcaption>" if nom_v else "") + "</figure>")
    videos = ""
    if cartes:
        videos = f"""
    <h2 id="video-kicker">En vidéo</h2>
    <div class="art-videos n{len(cartes)}" id="video-cards">{"".join(cartes)}</div>
    <p class="note">La vidéo YouTube se charge au clic et peut déposer ses propres cookies.</p>"""
    liens = "".join(lien(*x) for x in [x for x in tous_liens if x not in ailleurs] + autres_liens)
    i = [x["slug"] for x in tous].index(slug)
    avant, apres = tous[i - 1], tous[(i + 1) % len(tous)]
    voisins = "".join(f'<a class="c-{x["slug"]}" href="/artistes/{x["slug"]}/" rel="{rel}" aria-label="{mot} : {e(x["nom"])}">{FLECHE if rel == "prev" else ""}<b>{nom_html(x).replace("Moe Hals", "Moe&nbsp;Hals")}</b>{FLECHE if rel == "next" else ""}</a>'
                      for x, rel, mot in ((avant, "prev", "Artiste précédent"), (apres, "next", "Artiste suivant")))
    mur = "".join(f'<a class="affiche c-{x["slug"]}" href="/artistes/{x["slug"]}/"><img {entiere(x["slug"], "(max-width:900px) 50vw, 25vw", True)} alt="" {MESURES.get(x["slug"], MESURES[""])[1]}><b>{nom_html(x).replace("Moe Hals", "Moe&nbsp;Hals")}</b></a>' for x in tous[i + 1:] + tous[:i])
    ancre, mot = ("#ecouter", "Écouter") if ecouter else ("#suivre", "En vidéo")
    entendre = f'<a class="lien-main" href="{ancre}">{LECTURE}<span>{mot}</span></a>'
    classes = " ".join(["tete", "artiste", f"c-{slug}"] + ["nom-deux"] * (" " in nom) + ["photo-droite"] * (slug in A_DROITE) + ["sombre"] * (slug in SOMBRES))
    p_img, p_l, p_h, *phrase = PARTAGE.get(slug, (image, 1000, 1250))
    partage = f"{phrase[0]} {ou}" if phrase else f"{une}, {ou}" if une else f"En concert {ou}"
    qui = a.get("photo_credit") or CREDITS.get(slug)
    credit = f'<figcaption class="note art-credit">Photo © {e(qui, False)}</figcaption>' if qui else ""
    valeurs = {
        "titre": e(f"{nom} en concert à Bourg-en-Bresse le 17 avril 2027 · FLORE Festival", False),
        "description": e(DESCRIPTIONS[slug]), "url": url, "nom": e(nom, False), "nom_tenu": dit("\u00a0".join(e(nom, False).rsplit(" ", 1))), "nom_deux": "", "nom_lignes": nom_html(a) if slug == "lily" else e(nom, False).replace(" ", "<br>", 1).replace(" ", "\u00a0"),
        "classes": classes, "clair": "" if slug in SOMBRES else " clair", "theme": THEMES.get(slug, "#0C5D8E"), "voisins": voisins, "mur": mur, "entendre": entendre,
        "partage_texte": e(partage), "partage_image": e(p_img), "partage_l": str(p_l), "partage_h": str(p_h),
        "donnees": json.dumps(donnees(a, url, image), ensure_ascii=False, indent=1),
        "une": f'\n      <p class="etiq">{e(une, False)}</p>' if une else "", "genres": e(", ".join(a.get("genres", [])), False).replace("Piano-voix", '<span class="tenu">Piano-voix</span>'),
        "heure": e(a["heure"], False), "scene": e(a["scene"], False), "photo_jeu": entiere(slug, "(max-width:900px) 77vw, 50vw") + " " + MESURES.get(slug, MESURES[""])[0], "photo_alt": f"Portrait {de}{e(nom)}",
        "credit": credit, "bio": corps, "coup_de_coeur": coeur, "ecouter": ecouter, "videos": videos, "liens": liens, "fleche": FLECHE,
    }
    s = (RACINE / "scripts/artiste_gabarit.html").read_text(encoding="utf-8")
    s = re.sub(r"\{\{(\w+)\}\}", lambda m: valeurs[m.group(1)], s)
    assert s.count("Scène Schär") >= 3, f"{slug} : « Scène Schär » doit être écrite trois fois"
    dossier = RACINE / "artistes" / slug
    dossier.mkdir(exist_ok=True)
    (dossier / "index.html").write_text(s, encoding="utf-8")
    print("Écrit :", f"artistes/{slug}/index.html")


def tenir(texte):
    """Espaces insécables autour des signes doubles : jamais un « : » seul en début de ligne. Aucun mot ne change."""
    return re.sub(r" (?=[:;!?»])|(?<=«) ", "\u00a0", texte)


def riche(texte):
    """*titre* devient <em>titre</em>."""
    texte = tenir(texte)
    return "".join(f"<em>{e(m, False)}</em>" if i % 2 else e(m, False) for i, m in enumerate(texte.split("*")) if m)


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


if __name__ == "__main__":
    artistes = json.loads((RACINE / "assets/data/artistes.json").read_text(encoding="utf-8"))
    for artiste in artistes:
        page(artiste, artistes)
