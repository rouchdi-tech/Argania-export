#!/usr/bin/env python3
"""Vérifie que les chiffres affichés dans la documentation correspondent aux artefacts.

Contrôles structurels (aucune expression régulière sur la prose) :
- le manifeste décrit exactement les fichiers présents dans `docs/livrables/` ;
- la pièce n° 4 contient bien 13 fichiers (7 étapes, formats natifs) ;
- le workflow n8n garde 17 nœuds et 7 garde-fous ;
- les tables de conformité listent bien 9 pièces, côté README et côté docs/.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ECHECS: list[str] = []
LIVRABLES = Path('docs/livrables')
MANIFESTE = LIVRABLES / 'MANIFESTE.txt'


def fichiers_manifestes(texte: str) -> set[str]:
    return set(re.findall(r'^\s{2}(docs/livrables/\S+)\s', texte, flags=re.M))


def main() -> int:
    manifeste = MANIFESTE.read_text(encoding='utf-8')
    decrits = fichiers_manifestes(manifeste)
    presents = {
        str(chemin).replace('\\', '/')
        for chemin in LIVRABLES.rglob('*')
        if chemin.is_file() and chemin.name != 'MANIFESTE.txt'
    }
    manquants = sorted(decrits - presents)
    non_decrits = sorted(presents - decrits)
    if manquants:
        ECHECS.append(f'manifeste : {len(manquants)} fichier(s) absent(s) — {manquants[:3]}')
    if non_decrits:
        ECHECS.append(f'manifeste : {len(non_decrits)} fichier(s) non décrit(s) — {non_decrits[:3]}')

    metiers = sorted((LIVRABLES / '04_LIVRABLES').iterdir())
    if len(metiers) != 13:
        ECHECS.append(f'04_LIVRABLES : {len(metiers)} fichiers au lieu de 13')
    etapes = {
        trouve.group(1)
        for chemin in metiers
        if (trouve := re.search(r'_L(\d)_', chemin.name))
    }
    if etapes != set('0123456'):
        ECHECS.append(f'04_LIVRABLES : étapes {sorted(etapes)} au lieu de L0–L6')

    workflow = json.loads(
        Path('docs/workflow/n8n/argania-export-7-etapes.json').read_text(encoding='utf-8')
    )
    noeuds = workflow['nodes']
    gardes = [n for n in noeuds if n['name'].endswith('· garde-fou')]
    if len(noeuds) != 17:
        ECHECS.append(f'workflow n8n : {len(noeuds)} nœuds au lieu de 17')
    if len(gardes) != 7:
        ECHECS.append(f'workflow n8n : {len(gardes)} garde-fous au lieu de 7')

    for chemin, attendu in ((Path('README.md'), 9), (Path('docs/conformite/README.md'), 9)):
        lignes = chemin.read_text(encoding='utf-8').splitlines()
        pieces = [l for l in lignes if re.match(r'^\|\s*\d\s*\|', l)]
        if len(pieces) != attendu:
            ECHECS.append(f'{chemin} : {len(pieces)} lignes numérotées au lieu de {attendu}')

    if ECHECS:
        print('Incohérences :')
        for echec in ECHECS:
            print(' -', echec)
        return 1
    print(
        f'Cohérence vérifiée : {len(decrits)} fichiers décrits, '
        f'{len(metiers)} livrables métier, {len(noeuds)} nœuds n8n, 9 pièces listées.'
    )
    return 0


if __name__ == '__main__':
    sys.exit(main())
