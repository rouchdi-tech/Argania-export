#!/usr/bin/env python3
"""Valide réellement les métadonnées du dépôt : YAML, issue forms et CITATION.cff.

Dépendances : `pip install pyyaml jsonschema`.
Les schémas officiels sont téléchargés une fois puis mis en cache hors du dépôt.
"""
from __future__ import annotations

import json
import sys
import tempfile
import urllib.request
from pathlib import Path

import jsonschema
import yaml

CACHE = Path(tempfile.gettempdir()) / 'argania-schemas'
ECHECS: list[str] = []


class Chargeur(yaml.SafeLoader):
    """SafeLoader sans résolveur d'horodatage : les dates restent des chaînes."""


Chargeur.yaml_implicit_resolvers = {
    initiale: [(tag, regex) for tag, regex in resolvers if tag != 'tag:yaml.org,2002:timestamp']
    for initiale, resolvers in yaml.SafeLoader.yaml_implicit_resolvers.items()
}

SCHEMAS = {
    'issue-forms.json': 'https://json.schemastore.org/github-issue-forms.json',
    'issue-config.json': 'https://json.schemastore.org/github-issue-config.json',
    'cff-1.2.0.json': (
        'https://raw.githubusercontent.com/citation-file-format/'
        'citation-file-format/1.2.0/schema.json'
    ),
}


def schema(nom: str) -> dict:
    CACHE.mkdir(parents=True, exist_ok=True)
    chemin = CACHE / nom
    if not chemin.exists():
        with urllib.request.urlopen(SCHEMAS[nom], timeout=60) as reponse:
            chemin.write_bytes(reponse.read())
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
    try:
        jsonschema.validate(donnees, schema(nom_schema))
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
