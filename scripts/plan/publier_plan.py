#!/usr/bin/env python3
"""Plan public du festival, tiré du plan du QG (ImplantCAD + emplacements publiés).

Lit dans la base, avec la clé du Trousseau :
  - le projet ImplantCAD (outils_docs, outil implantcad) : murs des halls, scène, zones publiques ;
  - la table emplacements (numéros officiels, type, phase, exposant attribué) ;
  - les exposants dont la fiche est en ligne (fiche_site_active) : leur nom apparaît sur leur stand.
Écrit assets/data/plan.json, lu par /plan-interactif/.

Ne passe au public QUE ce qui est listé ici (liste blanche) : jamais les loges, le backstage, la technique,
la sécurité interne, les partenaires non annoncés, ni les emplacements des phases pas encore ouvertes.

Usage : python3 -I scripts/plan/publier_plan.py [--phases P1,P2]   (toutes les phases par défaut)
"""
import base64, gzip, json, os, re, subprocess, sys, unicodedata, urllib.request, datetime

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SORTIE = os.path.join(RACINE, 'assets', 'data', 'plan.json')
SUPA = 'https://pgynroiarvigymgteoch.supabase.co'

# Partenaires annoncés publiquement : seuls leurs noms vont sur le plan (les autres : « Partenaire »)
ANNONCES = {'AFDIAG': 'AFDIAG', 'GUTSENSE': 'Gutsense', 'SCHAR': 'Schär'}

# Zones publiques : libellé du CAD (début) → ce que voit le public
ZONES = [
    ('ENTRÉE PUBLIC', 'entree', 'Entrée 2', "L'entrée du festival, entre le Hall A et le Hall B : contrôle des billets et bracelets."),
    ('SORTIE PUBLIC', 'sortie', 'Sortie', 'Sortie du public.'),
    ('Accueil FLORE', 'accueil', 'Accueil et infos', 'Questions, objets trouvés, infos allergènes : l\'équipe FLORE vous répond.'),
    ('VESTIAIRE', 'vestiaire', 'Vestiaire', 'Pour déposer manteaux et sacs.'),
    ('ESPACE ENFANTS', 'enfants', 'Espace enfants', 'Ateliers et jeux pour les plus jeunes.'),
    ('ESPACE BIEN-ÊTRE', 'bienetre', 'Espace bien-être', 'Un coin calme pour souffler, prendre soin de soi et rencontrer des professionnels.'),
    ('SCHÄR', 'partenaire', 'Espace Schär', 'L\'espace de Schär, partenaire de FLORE.'),
    ('Boutique FLORE', 'flore', 'Stand FLORE', 'Le stand officiel du festival.'),
    ('POSTE DE SECOURS', 'secours', 'Poste de secours', "En cas de besoin, l'équipe FLORE vous oriente."),
]
# Bâtiment Ainterexpo entre les deux halls (relevé sur le fond de plan Ainterexpo, en mètres, repère du CAD) :
# hall d'accueil (sas nord, accueil, vestiaire), passage FLORE vers les deux halls, et les deux blocs de toilettes publiques.
BATIMENT = {
    'sol': [[49.75, 26.7], [60.25, 26.7], [60.25, 45.3], [67.93, 45.3], [67.93, 53.4], [61.05, 53.4], [61.05, 57.9], [49.75, 57.9]],
    'portes': [{'x': 49.75, 'y': 52.4, 'vers': 'A'}, {'x': 67.93, 'y': 49.3, 'vers': 'B'}],
    'toilettes': [[49.95, 57.9, 8.4, 9.0], [61.25, 53.4, 6.5, 8.0]],
}
# Mobilier public dessiné sur le plan (libellé du CAD, début) → type de dessin. Jamais les loges (x < 50 et y < 48 : backstage du Hall A).
MOBILIER = [
    ('Table 180 × 80', 'table'), ('Table brasserie', 'brasserie'), ('Mange-debout', 'debout'), ('Bac à plante', 'plante'),
    ('Plante haute', 'plante'), ('Comptoir INFO FESTIVAL', 'comptoir'), ('Banque de vente boutique', 'comptoir'),
    ('Casiers électroniques', 'casiers'), ('Banc parents', 'banc'), ('Totem Schär', 'totem'), ('Machine à pince', 'jeu'),
    ('Fauteuils fixes auditorium', 'sieges'),
]
# Cadres de mise en page du CAD réutilisés comme zones publiques
CADRES = [
    ('Scène', 'scene', 'La Scène', 'Les concerts de la journée.'),
    ('Auditorium', 'causeries', 'Les Causeries', 'L\'auditorium des Causeries : rencontres et échanges, assis.'),
]

def cle():
    r = subprocess.run(['security', 'find-generic-password', '-a', 'flore', '-s', 'FLORE Supabase secret', '-w'], capture_output=True, text=True)
    if not r.stdout.strip(): sys.exit('Clé « FLORE Supabase secret » introuvable dans le Trousseau.')
    return r.stdout.strip()

def get(chemin, k):
    r = urllib.request.Request(SUPA + chemin, headers={'apikey': k, 'Authorization': 'Bearer ' + k})
    with urllib.request.urlopen(r, timeout=30) as f:
        return json.loads(f.read())

def simple(t):
    t = unicodedata.normalize('NFD', (t or '').lower())
    return re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in t if unicodedata.category(c) != 'Mn')).strip('-')

def sans_accent(t):
    return ''.join(c for c in unicodedata.normalize('NFD', t or '') if unicodedata.category(c) != 'Mn').upper()

def boite(objs):
    xs = [o['x'] for o in objs] + [o['x'] + o['w'] for o in objs]
    ys = [o['y'] for o in objs] + [o['y'] + o['h'] for o in objs]
    return [round(min(xs), 2), round(min(ys), 2), round(max(xs) - min(xs), 2), round(max(ys) - min(ys), 2)]

def main():
    phases = {'P1', 'P2', 'P3', 'P4', 'P5'}
    if '--phases' in sys.argv:
        phases = set(sys.argv[sys.argv.index('--phases') + 1].split(','))
    k = cle()
    doc = get('/rest/v1/outils_docs?select=donnees&outil=eq.implantcad&chemin=eq.projects&order=maj_le.desc&limit=1', k)[0]['donnees']
    cad = json.loads(gzip.decompress(base64.b64decode(doc['dataz'])))
    objs = cad['objects']
    emp = get('/rest/v1/emplacements?select=num,hall,type,phase,exposant_id,libelle,hors_plan&order=num', k)
    expo = get('/rest/v1/exposants?select=id,slug,fiche_publique,fiche_test&fiche_site_active=eq.true&fiche_publique=not.is.null', k)
    publics = {}
    for x in expo:
        if x.get('fiche_test'): continue
        nom = (x['fiche_publique'] or {}).get('nom') or ''
        publics[x['id']] = {'nom': nom, 'slug': simple(nom) or x['slug']}

    # Murs : les deux halls (calque salle, rectangles sans libellé) + la tribune
    salle = [o for o in objs if o['layer'] == 'salle' and o['type'] == 'rect']
    halls = []
    for o in salle:
        if o.get('id') == 'hallA': halls.append({'id': 'A', 'nom': 'Hall A', 'r': boite([o])})
        elif not o.get('label') and 60 < o['x'] < 70 and o['y'] < 20: halls.append({'id': 'B', 'nom': 'Hall B', 'r': boite([o])})
    zones = []
    tribune = [o for o in salle if not o.get('label') and 8 < o['x'] < 10 and 85 < o['y'] < 90]
    if tribune: zones.append({'id': 'gradins', 'type': 'gradins', 'nom': 'Gradins', 'desc': 'Places assises face à la scène.', 'r': boite(tribune)})
    tables = [o for o in objs if (o.get('label') or '').startswith('Table 180 × 80 + 6 chaises')]
    if tables:
        b = boite(tables); zones.append({'id': 'repas', 'type': 'repas', 'nom': 'Espace repas', 'desc': 'Tables pour manger et discuter, à deux pas du Jardin des Saveurs.', 'r': [b[0] - .5, b[1] - .5, b[2] + 1, b[3] + 1]})
    for debut, typ, nom, desc in CADRES:
        c = [o for o in objs if o['layer'] == 'miseenpage' and (o.get('label') or '').startswith(debut)]
        if c: zones.append({'id': typ, 'type': typ, 'nom': nom, 'desc': desc, 'r': boite(c[:1])})
    for debut, typ, nom, desc in ZONES:
        z = [o for o in objs if o['type'] == 'zone' and (o.get('label') or '').startswith(debut)]
        if z: zones.append({'id': typ, 'type': typ, 'nom': nom, 'desc': desc, 'pts': [[round(a, 2), round(b, 2)] for a, b in z[0]['pts']]})

    # Stands : géométrie du CAD (objets portant le numéro), informations de la table emplacements
    geo = {}
    for o in objs:
        if o.get('num') and o['type'] == 'rect': geo.setdefault(o['num'], []).append(o)
    stands = []
    for e in emp:
        if e['type'] == 'loge' or e.get('hors_plan') or e['num'] not in geo: continue
        if e['type'] == 'exposant' and e['hall'] == 'B' and e.get('phase') not in phases and e['exposant_id'] not in publics: continue
        s = {'num': e['num'], 'hall': e['hall'], 'type': e['type'], 'r': boite(geo[e['num']])}
        face = next((o.get('face') for o in geo[e['num']] if o.get('face')), None)
        if face: s['face'] = face
        if e.get('phase'): s['phase'] = e['phase']
        if e['type'] == 'bar': s['nom'] = 'Bar'
        elif e['type'] in ('partenaire', 'activation'):
            if e['type'] == 'activation': continue          # déjà dessiné par sa zone (Espace Schär)
            cle_nom = sans_accent((e.get('libelle') or '').split('·')[0].strip())
            s['nom'] = ANNONCES.get(cle_nom, 'Partenaire')
        elif e['exposant_id'] in publics:
            s['exposant'] = publics[e['exposant_id']]
        stands.append(s)

    # Sol de circulation : le cadre « Entrée » du CAD (sas, contrôle, accueil, vestiaire) entre les deux halls
    circulation = [boite([o]) for o in objs if o['layer'] == 'miseenpage' and (o.get('label') or '').startswith('Entrée')]
    tous = [h['r'] for h in halls] + [z['r'] for z in zones if 'r' in z]
    x0 = min(r[0] for r in tous) - 2; y0 = min(r[1] for r in tous) - 2
    x1 = max(r[0] + r[2] for r in tous) + 2; y1 = max(r[1] + r[3] for r in tous) + 2
    mob = []
    for o in objs:
        if o['type'] != 'rect' or o['layer'] not in ('mobilier', 'salle'): continue
        lab = o.get('label') or ''
        t = next((t for d, t in MOBILIER if lab.startswith(d)), None)
        if not t or (o['x'] < 50 and o['y'] < 48): continue
        mob.append({'t': t, 'r': [round(o['x'], 2), round(o['y'], 2), round(o['w'], 2), round(o['h'], 2)], 'rot': o.get('rot') or 0})
    br = [m for m in mob if m['t'] == 'brasserie']
    for groupe in ([m for m in br if m['r'][0] < 90], [m for m in br if m['r'][0] >= 90]):
        if groupe:
            b = boite([{'x': m['r'][0], 'y': m['r'][1], 'w': m['r'][2], 'h': m['r'][3]} for m in groupe])
            zones.append({'id': 'guinguette' + str(len([z for z in zones if z['type'] == 'guinguette']) + 1), 'type': 'guinguette', 'nom': 'Guinguette',
                          'desc': 'Tables et bancs pour manger ou boire un verre, à côté du bar.', 'r': [b[0] - .4, b[1] - .4, b[2] + .8, b[3] + .8]})
    plan = {'maj': datetime.date.today().isoformat(), 'phases': sorted(phases), 'bornes': [round(x0, 1), round(y0, 1), round(x1 - x0, 1), round(y1 - y0, 1)],
            'halls': halls, 'circulation': circulation, 'batiment': BATIMENT, 'zones': zones, 'stands': stands, 'mobilier': mob}
    json.dump(plan, open(SORTIE, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    n = {}
    for s in stands: n[s['type']] = n.get(s['type'], 0) + 1
    print('plan.json :', len(halls), 'halls,', len(zones), 'zones,', n, '· phases', ','.join(sorted(phases)), '· exposants nommés :', sum(1 for s in stands if 'exposant' in s))

if __name__ == '__main__':
    main()
