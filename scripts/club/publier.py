#!/usr/bin/env python3
"""Génère la vitrine publique du Club Influence (section « Le club » de /club-influence/).

Source : les membres acceptés dont la fiche a le double accord (fiche_membre : le membre, dans son espace ;
fiche_flore : FLORE, dans le Dashboard). Seuls le prénom, le pseudo, la ville, la bio et les liens des réseaux
sont publiés : jamais l'e-mail, le téléphone, le nom de famille ni le nombre d'abonnés.

Écrit : assets/data/club.json
Usage :
  python3 -I scripts/club/publier.py          lit la base (clé du Trousseau)
  python3 -I scripts/club/publier.py --test   membres fictifs, pour relire la mise en page en local
Le script ne pousse rien : relire en local, puis committer.
"""
import json, os, re, subprocess, sys, urllib.request

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SORTIE = os.path.join(RACINE, 'assets', 'data', 'club.json')
SUPA = 'https://pgynroiarvigymgteoch.supabase.co'
RESEAUX = {'instagram', 'tiktok', 'youtube', 'facebook', 'pinterest', 'blog', 'linkedin', 'twitch', 'autre'}

def cle():
    r = subprocess.run(['security', 'find-generic-password', '-a', 'flore', '-s', 'FLORE Supabase secret', '-w'], capture_output=True, text=True)
    if not r.stdout.strip():
        sys.exit('Clé « FLORE Supabase secret » introuvable dans le Trousseau.')
    return r.stdout.strip()

def lire():
    k = cle()
    q = '/rest/v1/club_membres?select=prenom,pseudo,ville,bio,reseaux,reseau_principal&statut=eq.accepte&fiche_membre=is.true&fiche_flore=is.true&order=statut_le.asc'
    with urllib.request.urlopen(urllib.request.Request(SUPA + q, headers={'apikey': k, 'Authorization': 'Bearer ' + k}), timeout=20) as r:
        return json.loads(r.read().decode('utf-8'))

def propre(t, n):
    t = re.sub(r'[<>]', '', str(t or '')).strip()
    return t[:n]

def lien_sur(u):
    u = str(u or '').strip()
    return u if re.match(r'^https://[^\s"<>]{4,300}$', u) else None

def membre(m):
    res = []
    for x in (m.get('reseaux') or [])[:6]:
        if x.get('reseau') in RESEAUX and lien_sur(x.get('lien')):
            res.append({'reseau': x['reseau'], 'lien': lien_sur(x['lien'])})
    princ = m.get('reseau_principal') if m.get('reseau_principal') in RESEAUX else (res[0]['reseau'] if res else None)
    res.sort(key=lambda x: x['reseau'] != princ)
    return {'prenom': propre(m.get('prenom'), 80), 'pseudo': propre(m.get('pseudo'), 80).lstrip('@'), 'ville': propre(m.get('ville'), 80) or None,
            'bio': propre(m.get('bio'), 600) or None, 'reseaux': res}

def main():
    if '--test' in sys.argv:
        brut = [{'prenom': 'Camille', 'pseudo': 'camille.sansgluten', 'ville': 'Lyon', 'bio': 'Recettes sans gluten du quotidien, testées en famille.', 'reseaux': [{'reseau': 'instagram', 'lien': 'https://www.instagram.com/exemple'}]},
                {'prenom': 'Inès', 'pseudo': 'ines.cuisine', 'ville': 'Annecy', 'bio': 'Cœliaque depuis 10 ans, je partage mes bonnes adresses.', 'reseaux': [{'reseau': 'tiktok', 'lien': 'https://www.tiktok.com/@exemple'}, {'reseau': 'instagram', 'lien': 'https://www.instagram.com/exemple'}]},
                {'prenom': 'Hugo', 'pseudo': 'hugo.sanslactose', 'ville': None, 'bio': None, 'reseaux': [{'reseau': 'youtube', 'lien': 'https://www.youtube.com/@exemple'}]}]
    else:
        brut = lire()
    membres = [membre(m) for m in brut if m.get('pseudo')]
    os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
    with open(SORTIE, 'w', encoding='utf-8') as f:
        json.dump({'membres': membres, 'test': '--test' in sys.argv}, f, ensure_ascii=False, indent=1)
    print(len(membres), 'membre(s) écrit(s) dans', os.path.relpath(SORTIE, RACINE))

if __name__ == '__main__':
    main()
