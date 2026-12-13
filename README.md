# FLORE Festival · Site officiel

Site web du **FLORE Festival**, le premier festival musical et culinaire 100 % sans gluten
et sans lactose. Une production de **MG Entertainment**.

🌐 **Production :** https://flore-festival.fr
📍 **Édition 2027 :** samedi 17 avril 2027, à Ainterexpo (Bourg-en-Bresse, Ain) — date/lieu volontairement absents du site public tant que le reveal officiel n'a pas eu lieu, voir mémoire projet.

## Stack

Site statique, sans build : HTML/CSS/JS en un seul fichier ([index.html](index.html)).

- Polices : Fraunces + DM Sans (Google Fonts)
- Animations au scroll : [AOS](https://github.com/michalsnik/aos) (CDN)
- Hébergement : GitHub Pages + domaine `flore-festival.fr` (voir [CNAME](CNAME))

## Structure

| Fichier | Rôle |
|---|---|
| `index.html` | Page d'accueil FR (site multi-pages, voir sections plus bas) |
| `en/`, `italia/`, `deutschland/`, `espana/` | Pages langue, **générées** par `i18n/build.py`, jamais éditées à la main (voir section dédiée) |
| `i18n/` | Template + contenu JSON + script de build des pages langue |
| `guide/` | Le Guide FLORE, carte interactive des adresses SG/SL (voir section dédiée) |
| `404.html` | Page d'erreur personnalisée |
| `assets/nav.js` | Nav partagée injectée sur toutes les pages FR (méga-menu + Guide) |
| `assets/flore.css` | Feuille de style partagée par tout le site |
| `CNAME` | Domaine personnalisé GitHub Pages |
| `robots.txt` | Indexation moteurs de recherche |
| `.nojekyll` | Désactive le traitement Jekyll de GitHub Pages |

## Développement local

Aucune dépendance. Ouvrir `index.html` dans un navigateur, ou servir le dossier :

```bash
python3 -m http.server 8000   # puis http://localhost:8000
```

## Déploiement

Tout push sur la branche `main` est publié automatiquement par GitHub Pages.

- **Dépôt :** https://github.com/thisisit-event/flore-festival
- **URL GitHub :** https://thisisit-event.github.io/flore-festival/
- **Domaine cible :** https://flore-festival.fr

## Connexion du domaine `flore-festival.fr`

Le domaine est géré chez **Infomaniak**. Dans le *Gestionnaire de zone DNS*
d'Infomaniak (Manager > Domaines > flore-festival.fr > Zone DNS) :

1. **Supprimer** l'enregistrement `A` existant de `flore-festival.fr` (`@`)
   qui pointe vers `172.66.0.70`.
2. **Ajouter 4 enregistrements `A`** sur `@` (apex) vers GitHub Pages :
   ```
   185.199.108.153
   185.199.109.153
   185.199.110.153
   185.199.111.153
   ```
3. *(Optionnel, IPv6)* ajouter 4 enregistrements `AAAA` sur `@` :
   ```
   2606:50c0:8000::153
   2606:50c0:8001::153
   2606:50c0:8002::153
   2606:50c0:8003::153
   ```
4. **Sous-domaine `www`** : enregistrement `CNAME`
   `www` → `thisisit-event.github.io.`
5. **Ne pas toucher aux enregistrements `MX`** (`mta-gw.infomaniak.ch`) :
   ils font fonctionner l'email `contact@flore-festival.fr`.

Après propagation DNS (de quelques minutes à 24 h), GitHub vérifie le domaine,
provisionne un certificat HTTPS, puis on active **Enforce HTTPS** dans
*Settings > Pages* du dépôt.

## Pages langue (EN / IT / DE / ES)

Le site a 4 versions traduites, pensées comme des landing pages compactes
(pas des répliques complètes de la homepage FR) : `/en/`, `/italia/`,
`/deutschland/`, `/espana/`. Chacune a sa propre stratégie SEO par pays
(mots-clés, section "pourquoi ce pays" avec des arguments de proximité
réels — pas de fausse promesse de proximité pour l'Espagne, trop loin
d'Ainterexpo) et sa propre FAQ (schema `FAQPage` inclus).

**Ces 4 pages sont générées, jamais éditées à la main.** Le mécanisme
vit dans `i18n/` :

- `i18n/template.html` — structure HTML commune aux 4 langues (nav, hero,
  concept, promesse, section géo, FAQ, billetterie, footer), avec des
  tokens `{{COMME_CECI}}` à la place de tout texte traduisible.
- `i18n/content/{en,it,de,es}.json` — le texte de chaque langue : mêmes
  clés, valeurs traduites. C'est le seul fichier à modifier pour changer
  le contenu d'une langue existante.
- `i18n/build.py` — lit le template + les 4 JSON, génère `en/index.html`,
  `italia/index.html`, `deutschland/index.html`, `espana/index.html`.
  Génère aussi le bloc `hreflang` réciproque (les 5 langues + `x-default`)
  identique sur les 4 pages, et le petit menu déroulant de langue dans la
  nav (`🌐 XX ▾`, réutilise les classes `.nav-item`/`.dropdown` déjà
  utilisées par le méga-menu FR).

**Pour changer le contenu d'une langue existante** (texte, FAQ, cartes) :
modifier le `.json` correspondant, puis :

```bash
python3 i18n/build.py
```

Ça régénère les 4 pages d'un coup, toujours structurellement identiques.

**Pour ajouter une 5e langue** : dupliquer un `.json`, l'adapter (y
compris la section géo — ne jamais inventer une proximité géographique
fausse, s'adapter au pays réel), ajouter son entrée dans `LANGUAGES` et
`LANGUAGE_LABELS` en haut de `i18n/build.py`, relancer le script. Il
reste 3 choses à faire à la main à ce moment-là (le script les rappelle
en fin d'exécution) : le hreflang de la page FR (`index.html`),
`sitemap.xml` (bloc hreflang réciproque sur toutes les URLs langue), et
`assets/nav.js` (le petit menu déroulant `🌐 FR ▾` du reste du site,
séparé du template puisque les pages FR/Guide/etc. ne passent pas par
`i18n/`).

**Pourquoi un vrai script plutôt que du copier-coller entre 4 fichiers**
(2026-07-27) : le site reste 100 % statique en production (GitHub Pages
sert du HTML pré-généré, aucun build ne tourne côté serveur) — ce script
ne casse pas ce principe, il tourne uniquement en local/en session avant
de commit les fichiers générés. L'alternative (éditer 4 fichiers HTML
quasi identiques à la main à chaque changement) est justement ce qui
posait problème : un oubli sur une langue, un hreflang qui devient
asymétrique, une nav qui diverge. Un seul JSON par langue + un script
supprime cette classe d'erreurs.

## Guide FLORE (refait le 13/12/2026)

`/guide/` est la carte publique des adresses et des marques sans gluten et sans
lactose. **Source unique : les fiches exposants validées de FLORE**
(`assets/data/exposants.json`, écrit par `scripts/exposants/publier.py`).
Plus de formulaire d'inscription au Guide : `/guide/inscription/` renvoie vers
`/exposants/`. L'ancien Guide (fiches déclaratives non contrôlées) est archivé
hors dépôt, dans iCloud/FLORE/Archives/Guide-2026-12-13.

- `scripts/guide/publier_guide.py` génère `guide/index.html`, une page par
  ville (`guide/<ville>/`), le JSON-LD (CollectionPage, ItemList) et le bloc
  du `sitemap.xml` entre `<!-- GUIDE:debut -->` et `<!-- GUIDE:fin -->`.
  Lancé automatiquement par `publier.py`. Ne jamais modifier ces pages à la main.
- Une adresse apparaît sur la carte seulement si le lieu de la fiche est une
  boutique, un restaurant ou un atelier : `publier.py` la géocode avec l'API
  Adresse de l'État (gratuite, sans clé). Les marques sans lieu restent dans
  la liste.
- Tant qu'aucune fiche réelle n'existe, la page affiche « Les premières
  adresses arrivent bientôt » et reste en `noindex`.
- `--test` génère 3 fiches fictives en `noindex` pour la démo locale, sans
  toucher au plan du site : ne jamais pousser ce rendu.
- Design et comportement : `assets/guide.css`, `assets/guide.js` (filtres,
  recherche, carte Leaflet, « Autour de moi », bascule liste / carte sur
  téléphone). Le Guide a sa propre barre et son pied de page, sans `nav.js`
  ni `footer.js`, pour exister en dehors du festival.

### Formulaire de candidature `/exposants/boutique/`

Un seul écran (pas un wizard), envoyé par email via Web3Forms comme les
autres formulaires. Suit les mêmes principes que le formulaire Guide :
- **Aucun champ fichier** : un champ texte facultatif `lien_photos` (URL vers
  Drive, Instagram...) + une note invitant à envoyer les photos par email à
  contact@flore-festival.fr si le candidat n'a pas de lien sous la main.
- **Case dédiée aux droits d'image** (`droits_image`), distincte du RGPD et
  des certifications SG/SL, sur le même modèle que le Guide.
- **Pas de certification FLORE demandée ici non plus** : les cases
  `certif_sg` / `certif_sl` / `etiquetage` sont de l'auto-déclaration du
  candidat, pas une demande de badge FLORE : la vérification physique par le
  Comité reste une étape ultérieure, hors formulaire.

Piège corrigé au passage (2026-07-04) : `.f-field label{text-transform:
uppercase}` s'appliquait par erreur à tous les `<label>` descendants, y
compris les cases à cocher `.f-check` imbriquées dans un `.f-field` : le
texte des engagements s'affichait tout en majuscules avec un espacement de
lettres illisible sur les phrases longues. Corrigé en `.f-field>label`
(enfant direct uniquement).

## À compléter / confirmer

- Lieu exact et adresse à Lagnieu
- Programmation artistique (line-up)
- Visuel de partage `og:image` pour les réseaux sociaux
- Lien réel de billetterie (formulaire newsletter actuellement en `mailto:`)
- Liens des réseaux sociaux (Instagram, etc.)
