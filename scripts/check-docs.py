#!/usr/bin/env python3
"""Vérifie les liens Markdown relatifs de tous les fichiers suivis par git.

Le contrôle porte sur l'ensemble de la documentation, pas seulement sur le
README : un lien cassé dans `docs/` doit faire échouer la CI.
"""
from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

RACINE = Path('.')
LIEN = re.compile(r'!?\[[^\]]*\]\((?!https?:|mailto:|#)([^)\s]+)')
CLOTURE = re.compile(r'^\s*(```|~~~)')


def fichiers_suivis() -> list[Path]:
    sortie = subprocess.run(
        ['git', 'ls-files', '-z', '*.md'],
        check=True,
        capture_output=True,
        text=True,
    ).stdout
    return [Path(chemin) for chemin in sortie.split('\0') if chemin]


def liens(texte: str):
    """Rend les liens hors blocs de code (les exemples n'ont pas à exister)."""
    dans_bloc = False
    for ligne in texte.splitlines():
        if CLOTURE.match(ligne):
            dans_bloc = not dans_bloc
            continue
        if dans_bloc:
            continue
        yield from LIEN.findall(ligne)


def main() -> int:
    fautes: list[str] = []
    fichiers = fichiers_suivis()
    for fichier in fichiers:
        texte = fichier.read_text(encoding='utf-8')
        for cible in liens(texte):
            cible = cible.split('#', 1)[0].split('?', 1)[0]
            if not cible:
                continue
            chemin = (fichier.parent / cible).resolve()
            if not chemin.exists():
                fautes.append(f'{fichier} → {cible}')

    if fautes:
        print('Liens cassés :')
        for faute in fautes:
            print(' -', faute)
        return 1

    print(f'Liens relatifs valides sur {len(fichiers)} fichiers Markdown suivis.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
