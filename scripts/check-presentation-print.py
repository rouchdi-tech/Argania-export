#!/usr/bin/env python3
"""Contrôle le PDF du support de soutenance rendu par Chrome, page par page.

Le support est une page d'impression au ratio du canevas 16:10, composée avec
un `zoom` de 1,14 (voir le bloc `@media print` de `docs/presentation/index.html`).
Ce réglage est fragile : un `zoom` plus fort, une capture plus haute ou une
grille élargie poussent le pied de page hors de la feuille, et le défaut ne se
voit qu'à l'impression. Ce script rend le PDF en headless et vérifie :

1. **structure** — une page par diapositive, à la taille déclarée (297 × 185,6 mm) ;
2. **débordement** — aucun texte, image ou tracé ne sort de la page, et chaque
   page porte son filet de pied de page (une page poussée sur la suivante le
   perd) ;
3. **vide** — l'écart entre le dernier contenu et le filet de pied de page reste
   sous 30 mm ; au-delà, la diapositive ne remplit plus sa page.

Le rendu vient de `docs/presentation/index.html` (la source versionnée), pas du
PDF de travail de la racine : c'est ce fichier qui est publié.

`--pdf CHEMIN` mesure un PDF déjà rendu au lieu de rendre la page source : c'est
la façon de contrôler un export donné (le PDF de travail, ou celui que sert le
site en production) avec exactement les mêmes règles, sans script jetable.
Seul PyMuPDF est alors nécessaire. `--detail` ajoute le vide mesuré page par
page : on voit ainsi où se situent les diapositives encore les plus vides.

Dépendances : Chrome (ou Chromium) et PyMuPDF (`pip install pymupdf`).
Sans l'un des deux, le contrôle est déclaré ignoré (code 0) : un clone neuf ou
la CI sans navigateur ne doivent pas échouer sur un outil absent. Un PDF rendu
qui viole les règles, lui, fait échouer le contrôle (code 1).

Usage : python scripts/check-presentation-print.py [--garder] [--pdf CHEMIN] [--detail]
        `--garder` conserve le PDF rendu et affiche son chemin.
        `--pdf CHEMIN` contrôle ce PDF au lieu de rendre la page source.
        `--detail` affiche le vide mesuré page par page.
"""
from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SUPPORT = RACINE / 'docs' / 'presentation' / 'index.html'

# 297 × 185,6 mm en points PostScript.
LARGEUR_PT = 297 / 25.4 * 72
HAUTEUR_PT = 185.6 / 25.4 * 72
TOLERANCE_PT = 0.75
# Vide maximal admis entre le dernier contenu et le filet de pied de page.
VIDE_MAX_MM = 30.0
MM = 25.4 / 72
# Marge de sécurité : un texte ou un tracé qui dépasse d'un point la page est
# déjà rogné à l'impression.
DEPASSEMENT_PT = 0.6

ECHECS: list[str] = []

# Navigateurs tentés dans l'ordre : variable d'environnement, PATH, emplacements
# d'installation par défaut (Windows, macOS, Debian/Ubuntu).
NAVIGATEURS = {
    'win32': [
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
        r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    ],
    'darwin': [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
    ],
}
SUR_PATH = ('google-chrome', 'google-chrome-stable', 'chromium',
            'chromium-browser', 'chrome', 'msedge')


# ---------------------------------------------------------------------------
# Outils
# ---------------------------------------------------------------------------
def navigateur() -> str | None:
    force = os.environ.get('CHROME_PATH')
    if force and Path(force).exists():
        return force
    for nom in SUR_PATH:
        trouve = shutil.which(nom)
        if trouve:
            return trouve
    for candidat in NAVIGATEURS.get(sys.platform, []):
        if Path(candidat).exists():
            return candidat
    return None


def rendre(pdf: Path) -> None:
    """Rend le support en PDF, sans en-tête ni pied de page du navigateur."""
    chrome = navigateur()
    assert chrome is not None
    profil = pdf.parent / 'profil'
    commande = [
        chrome,
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--disable-extensions',
        f'--user-data-dir={profil}',
        '--no-pdf-header-footer',
        # Laisse le temps aux images et à la police de se charger.
        '--virtual-time-budget=15000',
        f'--print-to-pdf={pdf}',
        SUPPORT.as_uri(),
    ]
    resultat = subprocess.run(commande, capture_output=True, text=True, timeout=180)
    if not pdf.exists():
        detail = (resultat.stderr or resultat.stdout or '').strip().splitlines()
        raise RuntimeError(
            f'Chrome n\'a produit aucun PDF (code {resultat.returncode})'
            + (f' : {detail[-1]}' if detail else '')
        )


def diapositives() -> int:
    """Nombre de diapositives déclarées dans la source (`<section class="slide…`)."""
    texte = SUPPORT.read_text(encoding='utf-8')
    return len(re.findall(r'<section\s+class="slide', texte))


# ---------------------------------------------------------------------------
# Mesures
# ---------------------------------------------------------------------------
def aplati(texte: str) -> str:
    return unicodedata.normalize('NFKD', texte).encode('ascii', 'ignore').decode()


def filet_pied(page) -> float | None:
    """Ordonnée du filet de pied de page : le trait horizontal large le plus bas.

    Le pied du support (`.foot`) est une bordure supérieure pleine largeur,
    posée au bas de la diapositive : sous 60 % de la hauteur de page, c'est le
    trait large le plus bas. On prend le plus bas et non le premier trouvé —
    le logigramme de la diapositive 18 contient lui aussi des traits larges.
    """
    largeur, hauteur = page.rect.width, page.rect.height
    candidats: list[float] = []
    for dessin in page.get_drawings():
        for item in dessin['items']:
            if item[0] == 'l':  # segment
                depart, arrivee = item[1], item[2]
                if (abs(depart.y - arrivee.y) <= 1.5
                        and abs(arrivee.x - depart.x) >= 0.45 * largeur
                        and min(depart.y, arrivee.y) > 0.6 * hauteur):
                    candidats.append(min(depart.y, arrivee.y))
            elif item[0] == 're':  # rectangle (bordure rendue en aplat)
                rect = item[1]
                if (rect.height <= 4 and rect.width >= 0.45 * largeur
                        and rect.y0 > 0.6 * hauteur):
                    candidats.append(rect.y0)
    return max(candidats) if candidats else None


def boites(page):
    """Boîtes de contenu de la page : (nature, rect, texte)."""
    aire = page.rect.width * page.rect.height
    for bloc in page.get_text('dict')['blocks']:
        if bloc['type'] == 0:
            for ligne in bloc['lines']:
                for span in ligne['spans']:
                    texte = span['text'].strip()
                    if texte:
                        yield 'texte', span['bbox'], texte
        else:
            yield 'image', bloc['bbox'], ''
    for dessin in page.get_drawings():
        rect = dessin['rect']
        # Les aplats pleine page (fond de diapositive) ne sont pas du contenu.
        if rect.width * rect.height < 0.9 * aire:
            yield 'tracé', (rect.x0, rect.y0, rect.x1, rect.y1), ''


def controler_page(page, numero: int) -> tuple[float | None, list[str]]:
    """Contrôle une page ; rend (vide en mm, avertissements)."""
    locale: list[str] = []
    largeur, hauteur = page.rect.width, page.rect.height

    if abs(largeur - LARGEUR_PT) > TOLERANCE_PT or abs(hauteur - HAUTEUR_PT) > TOLERANCE_PT:
        ECHECS.append(
            f'page {numero} : format {largeur * MM:.1f} × {hauteur * MM:.1f} mm '
            f'au lieu de 297,0 × 185,6 mm — la règle `@page` a changé'
        )

    pied = filet_pied(page)
    if pied is None:
        ECHECS.append(
            f'page {numero} : filet de pied de page introuvable — la diapositive '
            'déborde ou son pied est passé sur la page suivante'
        )

    bas_contenu = 0.0
    for nature, boite, texte in boites(page):
        x0, y0, x1, y1 = boite
        # Débordement de page, dans les quatre directions.
        if (x0 < -DEPASSEMENT_PT or y0 < -DEPASSEMENT_PT
                or x1 > largeur + DEPASSEMENT_PT or y1 > hauteur + DEPASSEMENT_PT):
            extrait = f' « {texte[:40]} »' if texte else ''
            ECHECS.append(
                f'page {numero} : {nature}{extrait} sort de la page '
                f'(x {x0 * MM:.0f}–{x1 * MM:.0f} mm, y {y0 * MM:.0f}–{y1 * MM:.0f} mm)'
            )
            continue
        if pied is not None and y1 < pied - 2 and y1 > bas_contenu:
            bas_contenu = y1

    if pied is None:
        return None, locale

    vide = (pied - bas_contenu) * MM
    if vide > VIDE_MAX_MM:
        ECHECS.append(
            f'page {numero} : {vide:.0f} mm de vide avant le pied de page '
            f'(maximum {VIDE_MAX_MM:.0f} mm) — la diapositive ne remplit plus sa page'
        )
    return vide, locale


def controler(pdf: Path, fourni: bool = False, detail: bool = False) -> None:
    """Contrôle un PDF ; `fourni` signale un export mesuré via `--pdf`,
    `detail` demande le vide mesuré page par page."""
    try:
        import pymupdf
    except ImportError:  # pragma: no cover - outil absent
        raise SystemExit('PyMuPDF indisponible : pip install pymupdf')

    document = pymupdf.open(pdf)
    attendues = diapositives()
    if document.page_count != attendues:
        if fourni:
            ECHECS.append(
                f'{document.page_count} pages pour {attendues} diapositives dans '
                'la source — cet export ne correspond pas au support versionné, '
                'ou une de ses diapositives a débordé sur une page supplémentaire'
            )
        else:
            ECHECS.append(
                f'{document.page_count} pages pour {attendues} diapositives — '
                'une diapositive a débordé sur une page supplémentaire'
            )

    vides: list[tuple[int, float | None]] = []
    for index, page in enumerate(document, start=1):
        vide, _ = controler_page(page, index)
        vides.append((index, vide))
        # Le numéro de diapositive doit apparaître, et sur la bonne page : un
        # décalage signale une diapositive coupée en deux.
        attendu = f'{index:02d} / {attendues:02d}'
        if aplati(attendu) not in aplati(page.get_text()):
            ECHECS.append(
                f'page {index} : le numéro « {attendu} » est absent — '
                'le contenu de la page ne correspond plus à sa diapositive'
            )

    if detail:
        print('Vide mesuré page par page, avant le pied de page :')
        for index, vide in vides:
            if vide is None:
                print(f'  page {index:02d} : pied de page introuvable')
            else:
                print(f'  page {index:02d} : {vide:5.1f} mm')

    if ECHECS:
        return

    mesures = [vide for _, vide in vides if vide is not None]
    if not mesures:
        print(f'Impression conforme : {document.page_count} pages, aucun débordement.')
        return
    # Page la plus vide : elle fixe la marge restante sous le plafond.
    pire_page, pire = max(((index, vide) for index, vide in vides
                           if vide is not None), key=lambda paire: paire[1])
    print(
        f'Impression conforme : {document.page_count} pages '
        f'de 297,0 × 185,6 mm, aucun débordement, '
        f'vide maximal {pire:.1f} mm page {pire_page} avant le pied de page '
        f'(moyenne {sum(mesures) / len(mesures):.1f} mm, plafond {VIDE_MAX_MM:.0f} mm).'
    )


def main() -> int:
    arguments = argparse.ArgumentParser(description=__doc__)
    arguments.add_argument('--garder', action='store_true',
                           help='conserve le PDF rendu et affiche son chemin')
    arguments.add_argument('--pdf', metavar='CHEMIN', type=Path,
                           help='contrôle ce PDF déjà rendu (par exemple un export '
                                'de la production) au lieu de rendre la page source')
    arguments.add_argument('--detail', action='store_true',
                           help='affiche le vide mesuré page par page')
    options = arguments.parse_args()

    if options.pdf is not None:
        if not options.pdf.is_file():
            arguments.error(f'PDF introuvable : {options.pdf}')
        print(f'Contrôle du PDF fourni : {options.pdf}')
        controler(options.pdf, fourni=True, detail=options.detail)
        if ECHECS:
            print('Impression non conforme :')
            for echec in ECHECS:
                print(' -', echec)
            return 1
        return 0

    if navigateur() is None:
        print('Contrôle d\'impression ignoré : aucun Chrome/Chromium trouvé '
              '(renseigner CHROME_PATH pour l\'activer).')
        return 0

    travail = Path(tempfile.mkdtemp(prefix='argania-print-'))
    try:
        pdf = travail / 'support.pdf'
        rendre(pdf)
        controler(pdf, detail=options.detail)
        if ECHECS:
            print('Impression non conforme :')
            for echec in ECHECS:
                print(' -', echec)
            print(f'\nPDF de diagnostic : {pdf}')
            options.garder = True
            return 1
        if options.garder:
            print(f'PDF rendu : {pdf}')
        return 0
    finally:
        if not options.garder:
            shutil.rmtree(travail, ignore_errors=True)


if __name__ == '__main__':
    sys.exit(main())
