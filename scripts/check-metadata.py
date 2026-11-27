#!/usr/bin/env python3
"""Valide réellement les métadonnées du dépôt : YAML, issue forms et CITATION.cff.

Dépendances : `pip install pyyaml jsonschema`.
Les schémas officiels sont versionnés dans `scripts/schemas/` : aucun accès
réseau n'est nécessaire, ni sur un poste hors ligne, ni en CI.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import jsonschema
import yaml

SCHEMAS = Path('scripts/schemas')
ECHECS: list[str] = []


class Chargeur(yaml.SafeLoader):
    """SafeLoader sans résolveur d'horodatage : les dates restent des chaînes."""


Chargeur.yaml_implicit_resolvers = {
    initiale: [(tag, regex) for tag, regex in resolvers if tag != 'tag:yaml.org,2002:timestamp']
    for initiale, resolvers in yaml.SafeLoader.yaml_implicit_resolvers.items()
}


def schema(nom: str) -> dict | None:
    chemin = SCHEMAS / nom
    if not chemin.exists():
        ECHECS.append(f'schéma absent : {chemin}')
        return None
    return json.loads(chemin.read_text(encoding='utf-8'))


def charger(chemin: Path):
    try:
        return yaml.load(chemin.read_text(encoding='utf-8'), Loader=Chargeur)
    except yaml.YAMLError as erreur:
        ECHECS.append(f'{chemin} : YAML invalide — {erreur}')
        return None


def valider(chemin: Path, donnees, nom_schema: str) -> None:
    if donnees is None:
        return
    modele = schema(nom_schema)
    if modele is None:
        return
    try:
        jsonschema.validate(donnees, modele)
        print(f'[ok] {chemin} conforme à {nom_schema}')
    except jsonschema.ValidationError as erreur:
        ECHECS.append(f'{chemin} : {erreur.message} (à {list(erreur.path)})')
        print(f'[échec] {chemin} — {erreur.message}')


def main() -> int:
    workflows = sorted(Path('.github/workflows').glob('*.yml'))
    modeles = sorted(Path('.github/ISSUE_TEMPLATE').glob('*.yml'))
    formulaires = [chemin for chemin in modeles if chemin.name != 'config.yml']
    config = Path('.github/ISSUE_TEMPLATE/config.yml')
    citation = Path('CITATION.cff')

    # Chaque fichier n'est lu et analysé qu'une fois, puis réutilisé.
    contenus = {}
    for chemin in workflows + modeles + [citation]:
        contenus[chemin] = charger(chemin)
        if contenus[chemin] is not None:
            print(f'[yaml] {chemin} : valide')

    for chemin in formulaires:
        valider(chemin, contenus[chemin], 'issue-forms.json')

    if config.exists():
        valider(config, contenus[config], 'issue-config.json')

    valider(citation, contenus[citation], 'cff-1.2.0.json')

    if ECHECS:
        print('\nÉchecs :')
        for echec in ECHECS:
            print(' -', echec)
        return 1
    print('\nMétadonnées valides.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
