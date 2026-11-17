"""Génère les visuels du produit (flacon 100 ml) avec un modèle d'image IA.

Les images sont téléchargées depuis l'API publique Pollinations (modèle `flux`,
aucune clé requise), puis recadrées en bas pour retirer la signature du service.
Le recadrage passe par Chrome headless, comme `gen-logigramme.py`.

    python scripts/gen-produit-images.py            # génère les visuels manquants
    python scripts/gen-produit-images.py --force    # régénère tout
    python scripts/gen-produit-images.py --only 01-flacon-produit
"""

from __future__ import annotations

import argparse
import pathlib
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request

RACINE = pathlib.Path(__file__).resolve().parent.parent
SORTIE = RACINE / 'docs' / 'produit' / 'images'
CHROME = pathlib.Path('C:/Program Files/Google/Chrome/Application/chrome.exe')
MODELE = 'flux'
MARGE_BASSE = 48  # pixels retirés en bas : signature « pollinations.ai »

# (fichier, largeur, hauteur, graine, prompt)
VISUELS = [
    (
        '01-flacon-produit',
        832,
        1216,
        4242,
        'photorealistic packshot of a 100 ml dark amber glass cosmetic bottle with a black dropper '
        'cap, a plain blank cream paper label with no text and no letters, golden argan oil visible '
        'through the glass, three quarter view, centred, soft studio lighting, seamless warm beige '
        'background, 85mm lens, sharp focus, catalogue product photo',
    ),
    (
        '02-etiquette-detail',
        1216,
        832,
        4243,
        'macro photography of the blank cream paper label of an amber glass oil bottle, textured '
        'uncoated paper, no text and no letters, a single glossy drop of golden argan oil running '
        'down the glass, soft window light, warm neutral background, 100mm macro lens',
    ),
    (
        '03-carton-12-flacons',
        1216,
        832,
        501,
        'kraft cardboard shipping box with open flaps, inside a cardboard grid holding twelve dark '
        'amber glass bottles, top view at forty five degrees, packing table, soft daylight, '
        'photorealistic, no text',
    ),
    (
        '04-palette-expedition',
        1216,
        832,
        4245,
        'photorealistic warehouse photo of a wooden euro pallet stacked with plain kraft cartons '
        'wrapped in transparent stretch film, blank white logistic labels with no text, clean export '
        'warehouse, forklift blurred in the background, cool daylight',
    ),
    (
        '05-huile-texture',
        1216,
        832,
        4246,
        'extreme macro of a drop of golden argan oil falling from a glass pipette into a small '
        'glass dish, warm honey coloured liquid, soft backlight, dark neutral background, high '
        'detail, commercial beauty photography',
    ),
]


def telecharger(prompt: str, largeur: int, hauteur: int, graine: int, cible: pathlib.Path) -> str:
    """Télécharge le visuel ; réessaie puis bascule sur un modèle plus léger (503 fréquent)."""
    derniere_erreur: Exception | None = None
    for modele in (MODELE, 'turbo'):
        requete = (
            'https://image.pollinations.ai/prompt/'
            + urllib.parse.quote(prompt, safe='')
            + '?'
            + urllib.parse.urlencode(
                {
                    'model': modele,
                    'nologo': 'true',
                    'width': largeur,
                    'height': hauteur,
                    'seed': graine,
                }
            )
        )
        for tentative in range(3):
            try:
                demande = urllib.request.Request(requete, headers={'User-Agent': 'argania-produit/1.0'})
                with urllib.request.urlopen(demande, timeout=180) as reponse:
                    cible.write_bytes(reponse.read())
                return modele
            except Exception as erreur:  # 503, coupure, délai…
                derniere_erreur = erreur
                time.sleep(4 * (tentative + 1))
    raise SystemExit(f'téléchargement impossible ({derniere_erreur})')


def recadrer(source: pathlib.Path, largeur: int, hauteur: int, cible: pathlib.Path) -> None:
    """Capture la partie haute de l'image pour retirer la signature en bas."""
    if not CHROME.exists():
        raise SystemExit(f'Chrome introuvable : {CHROME}')
    hauteur_visible = hauteur - MARGE_BASSE
    cible.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as dossier:
        page = pathlib.Path(dossier) / 'page.html'
        page.write_text(
            '<!doctype html><meta charset="utf-8">'
            '<body style="margin:0;overflow:hidden">'
            f'<div style="width:{largeur}px;height:{hauteur}px;overflow:hidden">'
            f'<img src="file:///{source.as_posix()}" style="display:block;width:{largeur}px;'
            f'height:{hauteur}px"></div></body>',
            encoding='utf-8',
        )
        subprocess.run(
            [
                str(CHROME),
                '--headless',
                '--disable-gpu',
                '--hide-scrollbars',
                '--no-sandbox',
                f'--window-size={largeur},{hauteur_visible}',
                f'--screenshot={cible}',
                page.as_uri(),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--force', action='store_true', help='régénère les images existantes')
    parser.add_argument('--only', help='limite la génération à un fichier (sans extension)')
    options = parser.parse_args()

    avec_travail = tempfile.TemporaryDirectory()
    dossier = pathlib.Path(avec_travail.name)
    for nom, largeur, hauteur, graine, prompt in VISUELS:
        if options.only and options.only != nom:
            continue
        cible = SORTIE / f'{nom}.png'
        if cible.exists() and not options.force:
            print(f'— {nom} : déjà présent')
            continue
        brut = dossier / f'{nom}.jpg'
        modele = telecharger(prompt, largeur, hauteur, graine, brut)
        recadrer(brut, largeur, hauteur - MARGE_BASSE, cible)
        print(f'✓ {nom}.png — {cible.stat().st_size // 1024} Ko — modèle {modele}')
    avec_travail.cleanup()
    return 0


if __name__ == '__main__':
    sys.exit(main())
