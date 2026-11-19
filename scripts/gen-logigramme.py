#!/usr/bin/env python3
"""Génère le logigramme du workflow d'export : SVG + PNG.

Le graphe suit docs/workflow/README.md : déclencheur webhook, moteur déterministe,
sept garde-fous successifs (un par étape L0…L6), chemin de blocage unique,
consolidation du dossier, validation humaine conditionnelle, réponse 200.

Sorties :
  docs/images/logigramme-workflow.svg   document source, vectoriel
  docs/images/logigramme-workflow.png   rendu 2× (3000 × 3804) pour le support et la vidéo
  docs/images/logigramme-workflow.pdf   rendu une page lisible, décisions oui/non par étape

Le SVG est écrit à la main (aucune dépendance). Le PNG et le PDF sont produits
en rasterisant ce SVG dans un navigateur Chromium/Edge headless déjà installé
sur la machine.

Usage :
  python scripts/gen-logigramme.py                # SVG + PNG 2× + PDF une page
  python scripts/gen-logigramme.py --scale 1      # PNG taille écran
  python scripts/gen-logigramme.py --svg-only     # pas de rasterisation
  python scripts/gen-logigramme.py --browser '/chemin/chrome'
"""

import argparse
import os
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "images" / "logigramme-workflow.svg"
OUT_PNG = ROOT / "docs" / "images" / "logigramme-workflow.png"
OUT_PDF = ROOT / "docs" / "images" / "logigramme-workflow.pdf"

W = 1500
CX = 400                 # axe de la colonne principale
BOX_L, BOX_R = 165, 635  # colonne principale : 470 de large
LANE = 1250              # bus des blocages
SIDE_L, SIDE_R = 1010, 1470

PURPLE = "#4207C4"
PURPLE_FILL = "#F3EEFE"
GREEN = "#1FA32A"
GREEN_FILL = "#EAF6EE"
ORANGE = "#B54708"
ORANGE_FILL = "#FEF0E4"
RED = "#B42318"
RED_FILL = "#FEE4E2"
INK = "#1B1B1F"
MUTED = "#6B6B75"
RULE = "#D5D3DE"
PANEL = "#F7F6FB"
FONT = "Segoe UI, Arial, Helvetica, sans-serif"

STEPS = [
    ("L0", "Sourcing et sélection", "poids = 100 %, score calculé", "XLSX · CSV", "valide"),
    ("L1", "Conformité réglementaire", "obligations sourcées et datées", "DOCX · XLSX · CSV", "à valider"),
    ("L2", "Transport", "offre retenue, pièces d'expédition", "XLSX · CSV", "valide"),
    ("L3", "Préparation douanière", "aucun contrôle douanier bloquant", "DOCX · XLSX · JSON", "à valider"),
    ("L4", "Exploitation", "événements ordonnés, sans doublon", "CSV · XLSX", "valide"),
    ("L5", "Risques et paiement", "exposition couverte, risque critique traité", "XLSX · CSV", "valide"),
    ("L6", "Performance", "coûts réconciliés au budget", "XLSX · CSV", "valide"),
]

STATUTS = [
    (GREEN, "valide", "aucune anomalie majeure → étape suivante"),
    (ORANGE, "à valider", "anomalie majeure → validation humaine"),
    (RED, "bloqué", "anomalie bloquante ou garde-fou → arrêt, 409"),
]

parts: list[str] = []


def add(s: str) -> None:
    parts.append(s)


def esc(value: str) -> str:
    return escape(value, {'"': "&quot;"})


def text(x, y, value, size=12, fill=INK, weight="normal", anchor="middle"):
    add(
        f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" '
        f'fill="{fill}" font-weight="{weight}" text-anchor="{anchor}">{esc(value)}</text>'
    )


def rect(x, y, w, h, fill="#FFFFFF", stroke=RULE, rx=10, sw=1.5):
    add(
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" ry="{rx}" '
        f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
    )


def line(x1, y1, x2, y2, color=PURPLE, w=2, arrow=None):
    m = f' marker-end="url(#{arrow})"' if arrow else ""
    add(
        f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" '
        f'stroke-width="{w}" stroke-linecap="round"{m}/>'
    )


def diamond(cx, cy, hw, hh, fill="#FFFFFF", stroke=PURPLE, sw=2):
    pts = f"{cx},{cy - hh} {cx + hw},{cy} {cx},{cy + hh} {cx - hw},{cy}"
    add(f'<polygon points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')


def process(y, title, sub, h=68):
    rect(BOX_L, y, BOX_R - BOX_L, h, fill="#FFFFFF", stroke=PURPLE, sw=1.8)
    text(CX, y + h * 0.42, title, 15, INK, "600")
    text(CX, y + h * 0.42 + 21, sub, 11.5, MUTED)


# --- bandeau -------------------------------------------------------------
add(f'<rect x="0" y="0" width="{W}" height="96" fill="{PURPLE}"/>')
text(48, 40, "Logigramme du workflow d'export", 24, "#FFFFFF", "600", "start")
text(48, 68, "Sept étapes, sept garde-fous, un seul chemin de blocage — workflow n8n de 17 nœuds", 13, "#D8CCFF", "normal", "start")
text(W - 48, 40, "EXP-2026-014 · Argania Cosmétique SARL", 14, "#FFFFFF", "600", "end")
text(W - 48, 64, "1 200 flacons · 28 800 EUR · Casablanca → Lyon", 12, "#D8CCFF", "normal", "end")

# --- panneau des trois statuts ------------------------------------------
rect(SIDE_L, 132, SIDE_R - SIDE_L, 246, fill=PANEL, stroke=RULE, rx=12)
text(SIDE_L + 24, 164, "Trois statuts, et rien d'autre", 14, INK, "600", "start")
sy = 196
for color, label, comment in STATUTS:
    add(f'<circle cx="{SIDE_L + 30}" cy="{sy - 4}" r="5" fill="{color}"/>')
    text(SIDE_L + 46, sy, label, 12.5, color, "700", "start")
    text(SIDE_L + 46, sy + 17, comment, 11, MUTED, "normal", "start")
    sy += 54
text(SIDE_L + 24, 366, "Statut dérivé des anomalies du moteur, jamais d'une appréciation libre.", 10.5, MUTED, "normal", "start")

# --- terminal de blocage (chemin unique) --------------------------------
BLOCK_Y = 412
line(LANE, BLOCK_Y, LANE, BLOCK_Y + 96, RED, 1.6)
rect(SIDE_L, BLOCK_Y, SIDE_R - SIDE_L, 96, fill=RED_FILL, stroke=RED, rx=12, sw=2)
text(SIDE_L + 24, BLOCK_Y + 32, "Marquer et notifier le blocage", 14.5, RED, "700", "start")
text(SIDE_L + 24, BLOCK_Y + 54, "motif + règle RG-Lx-yy · réponse 409 · run arrêté", 11.5, INK, "normal", "start")
text(SIDE_L + 24, BLOCK_Y + 74, "aucune étape suivante, aucune diffusion", 11, MUTED, "normal", "start")

# --- déclencheur et préparation -----------------------------------------
y = 132
rect(BOX_L, y, BOX_R - BOX_L, 74, fill=GREEN_FILL, stroke=GREEN, rx=37, sw=2)
text(CX, y + 32, "Déclencheur — webhook POST /webhook/argania-export", 14.5, INK, "600")
text(CX, y + 54, '{ "scenario": "nominal" | "perturbe" } · un runId par exécution', 11.5, MUTED)

line(CX, y + 74, CX, y + 100, arrow="arrow")
y += 100
process(y, "n8n · Déclencher l'export", "runId horodaté, journal ouvert, chemin de blocage armé")

line(CX, y + 68, CX, y + 94, arrow="arrow")
y += 94
process(y, "Exécuter le moteur — POST /api/chain", "sept étapes calculées, aucun recalcul dans l'orchestrateur")

line(CX, y + 68, CX, y + 94, arrow="arrow")
y += 94
process(y, "Contrôler la réponse", "ordre L0 → L6, statuts, anomalies, journal")

# --- les sept étapes et leurs garde-fous --------------------------------
STEP_H, GAP = 64, 74
y += 84
first_cy = last_cy = 0
for step, libelle, controle, formats, statut in STEPS:
    color, fill = (GREEN, GREEN_FILL) if statut == "valide" else (ORANGE, ORANGE_FILL)
    rect(BOX_L, y, BOX_R - BOX_L, STEP_H, fill="#FFFFFF", stroke=PURPLE, sw=1.8)
    add(f'<rect x="{BOX_L}" y="{y + 12}" width="4" height="{STEP_H - 24}" rx="2" fill="{color}"/>')
    text(BOX_L + 20, y + 25, f"{step} · {libelle}", 14, INK, "600", "start")
    text(BOX_L + 20, y + 42, f"garde-fou : {controle}", 11.5, MUTED, "normal", "start")
    text(BOX_L + 20, y + 57, f"livrables : {formats}", 10.5, PURPLE, "normal", "start")
    text(BOX_R - 16, y + 25, statut, 10.5, color, "700", "end")

    cy = y + STEP_H + GAP // 2
    line(CX, y + STEP_H, CX, cy - 27, arrow="arrow")
    diamond(CX, cy, 106, 27)
    text(CX, cy - 3, f"garde-fou {step}", 10.5, INK, "600")
    text(CX, cy + 13, "conforme ?", 9.5, MUTED)
    line(CX, cy + 27, CX, y + STEP_H + GAP, arrow="arrow")
    text(CX + 12, cy + 47, "oui", 10, GREEN, "600", "start")

    line(CX + 106, cy, LANE, cy, RED, 1.6)
    text(CX + 108, cy - 8, "non", 10, RED, "600", "start")

    first_cy = cy if not first_cy else first_cy
    last_cy = cy
    y += STEP_H + GAP

# bus des « non » : un seul chemin de blocage, vers le haut
line(LANE, last_cy, LANE, BLOCK_Y + 96, RED, 1.6, arrow="arrow-red")
add(
    f'<text transform="translate({LANE + 22},{(last_cy + BLOCK_Y + 96) / 2}) rotate(-90)" '
    f'font-family="{FONT}" font-size="11" fill="{RED}" text-anchor="middle">'
    "chemin de blocage — une seule anomalie bloquante suffit</text>"
)

# --- consolidation, décision, réponses ---------------------------------
y = last_cy + 27 + 26
line(CX, last_cy + 27, CX, y, arrow="arrow")
process(y, "Consolider le dossier", "fiches L0 → L6, anomalies, journal (26 entrées), dossier_json")
y += 68 + 30

line(CX, y - 30, CX, y, arrow="arrow")
diamond(CX, y + 40, 132, 40, fill=PANEL, stroke=PURPLE)
text(CX, y + 34, "étapes", 12, INK, "600")
text(CX, y + 52, "à valider ?", 12, INK, "600")

# branche « oui » : validation humaine avant diffusion
val_y = y + 52
line(CX + 132, y + 40, LANE - 100, y + 40, PURPLE, 2)
line(LANE - 100, y + 40, LANE - 100, val_y, PURPLE, 2, arrow="arrow")
text(CX + 144, y + 32, "oui", 10, ORANGE, "700", "start")
rect(SIDE_L, val_y, SIDE_R - SIDE_L, 84, fill=ORANGE_FILL, stroke=ORANGE, rx=12, sw=2)
text(SIDE_L + 24, val_y + 30, "Demander les validations humaines", 14, INK, "600", "start")
text(SIDE_L + 24, val_y + 50, "e-mail au responsable export · décision tracée", 11, MUTED, "normal", "start")
text(SIDE_L + 24, val_y + 69, "diffusion externe suspendue tant que la décision manque", 10.5, MUTED, "normal", "start")

# branche « non » : réponse directe
terminal_y = y + 130
line(CX, y + 80, CX, terminal_y, arrow="arrow")
text(CX + 12, y + 112, "non", 10, GREEN, "600", "start")

# convergence de la validation vers la réponse
mid = terminal_y + 45
line(LANE - 100, val_y + 84, LANE - 100, mid, PURPLE, 2)
line(LANE - 100, mid, BOX_R, mid, PURPLE, 2, arrow="arrow")

rect(BOX_L, terminal_y, BOX_R - BOX_L, 90, fill=GREEN_FILL, stroke=GREEN, rx=28, sw=2)
text(CX, terminal_y + 34, "Run terminé — réponse 200", 15, INK, "600")
text(CX, terminal_y + 56, "dossier_json complet, journal, statuts des sept étapes", 11.5, MUTED)
text(CX, terminal_y + 74, "archivage : nœud de stockage (S3, Postgres, Drive)", 10.5, MUTED)

# --- légende ------------------------------------------------------------
legend_y = terminal_y + 126
add(f'<line x1="0" y1="{legend_y - 30}" x2="{W}" y2="{legend_y - 30}" stroke="{RULE}" stroke-width="1"/>')
text(48, legend_y, "Légende", 11, MUTED, "700", "start")

rect(140, legend_y - 18, 26, 18, fill=GREEN_FILL, stroke=GREEN, rx=9, sw=1.6)
text(174, legend_y - 4, "déclencheur / fin", 10.5, INK, "normal", "start")
rect(330, legend_y - 18, 26, 18, fill="#FFFFFF", stroke=PURPLE, rx=4, sw=1.6)
text(364, legend_y - 4, "traitement", 10.5, INK, "normal", "start")
diamond(520, legend_y - 9, 18, 10, fill="#FFFFFF", stroke=PURPLE, sw=1.6)
text(548, legend_y - 4, "garde-fou (décision)", 10.5, INK, "normal", "start")
line(720, legend_y - 9, 760, legend_y - 9, RED, 1.6, arrow="arrow-red")
text(770, legend_y - 4, "« non » → chemin de blocage unique", 10.5, RED, "normal", "start")

text(48, legend_y + 30, "Source : docs/workflow/README.md (contrat d'API, garde-fous) · calculs : src/lib/engine.ts — 18 règles, 7 prompts.", 10.5, MUTED, "normal", "start")
text(48, legend_y + 50, "Données estimatives et fictives — aucun système officiel connecté, aucune déclaration déposée, aucun paiement exécuté.", 10.5, MUTED, "normal", "start")

H = legend_y + 62

head = (
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" '
    f'viewBox="0 0 {W} {H}" role="img" aria-labelledby="titre">\n'
    f"<title id=\"titre\">Logigramme du workflow d'export Argania — sept étapes, sept garde-fous</title>\n"
    f'<defs>\n'
    f'<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">'
    f'<path d="M 0 0 L 10 5 L 0 10 z" fill="{PURPLE}"/></marker>\n'
    f'<marker id="arrow-red" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">'
    f'<path d="M 0 0 L 10 5 L 0 10 z" fill="{RED}"/></marker>\n'
    f'</defs>\n'
    f'<rect width="{W}" height="{H}" fill="#FFFFFF"/>\n'
)

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(head + "\n".join(parts) + "\n</svg>\n", encoding="utf-8")
print(f"Écrit : {OUT} ({OUT.stat().st_size // 1024} Ko, {W}×{H})")


BROWSERS = (
    r"C:/Program Files/Google/Chrome/Application/chrome.exe",
    r"C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    r"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    r"C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
)


def png_size(path: Path) -> tuple[int, int]:
    return struct.unpack(">II", path.read_bytes()[16:24])


def find_browser(explicit: str | None) -> str | None:
    for candidat in (explicit, os.environ.get("CHROME_PATH"), shutil.which("chrome"), shutil.which("msedge"), *BROWSERS):
        if candidat and Path(candidat).exists():
            return str(candidat)
    return None


def rasterise(browser: str, scale: int) -> bool:
    """Capture le SVG dans un navigateur headless, à la taille exacte du dessin."""
    with tempfile.TemporaryDirectory() as profil:
        commande = [
            browser,
            "--headless",
            "--disable-gpu",
            "--no-sandbox",
            "--hide-scrollbars",
            f"--user-data-dir={profil}",
            f"--force-device-scale-factor={scale}",
            f"--window-size={W},{H}",
            f"--screenshot={OUT_PNG}",
            OUT.as_uri(),
        ]
        resultat = subprocess.run(commande, capture_output=True, text=True, timeout=180)
    if not OUT_PNG.exists() or OUT_PNG.stat().st_size == 0:
        erreur = (resultat.stderr or resultat.stdout).strip().splitlines()
        print(f"Échec de la rasterisation{' : ' + erreur[-1] if erreur else ''}", file=sys.stderr)
        return False
    largeur, hauteur = png_size(OUT_PNG)
    print(f"Écrit : {OUT_PNG} ({OUT_PNG.stat().st_size // 1024} Ko, {largeur}×{hauteur})")
    return True


def print_pdf(browser: str) -> bool:
    """Imprime le SVG dans un PDF d'une page lisible, au format du dessin."""
    page_width_in = W / 144.0
    page_height_in = H / 144.0
    with tempfile.TemporaryDirectory() as profil, tempfile.TemporaryDirectory() as travail:
        html_path = Path(travail) / "logigramme-print.html"
        html_path.write_text(
            "<!doctype html>\n"
            "<html><head><meta charset=\"utf-8\"><style>\n"
            f"@page {{ size: {page_width_in:.4f}in {page_height_in:.4f}in; margin: 0; }}\n"
            "html, body { margin: 0; padding: 0; }\n"
            "img { width: 98%; height: auto; display: block; margin: 0 auto; page-break-inside: avoid; }\n"
            "</style></head><body>\n"
            f"<img src=\"{OUT.as_uri()}\" alt=\"logigramme du workflow d'export Argania\">\n"
            "</body></html>\n",
            encoding="utf-8",
        )
        commande = [
            browser,
            "--headless",
            "--disable-gpu",
            "--no-sandbox",
            "--hide-scrollbars",
            f"--user-data-dir={profil}",
            f"--print-to-pdf={OUT_PDF}",
            "--print-to-pdf-no-header",
            "--virtual-time-budget=2000",
            html_path.as_uri(),
        ]
        resultat = subprocess.run(commande, capture_output=True, text=True, timeout=180)
    if not OUT_PDF.exists() or OUT_PDF.stat().st_size == 0:
        erreur = (resultat.stderr or resultat.stdout).strip().splitlines()
        print(f"Échec de l'impression PDF{' : ' + erreur[-1] if erreur else ''}", file=sys.stderr)
        return False
    print(f"Écrit : {OUT_PDF} ({OUT_PDF.stat().st_size // 1024} Ko)")
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="Logigramme du workflow : SVG + PNG")
    parser.add_argument("--scale", type=int, default=2, help="facteur de résolution du PNG (défaut 2)")
    parser.add_argument("--svg-only", action="store_true", help="ne pas produire le PNG")
    parser.add_argument("--browser", help="navigateur Chromium/Edge à utiliser")
    args = parser.parse_args()

    if args.svg_only:
        return 0

    navigateur = find_browser(args.browser)
    if not navigateur:
        print(
            "PNG non généré : aucun Chrome/Edge trouvé."
            " Passer --browser ou définir CHROME_PATH, ou utiliser --svg-only.",
            file=sys.stderr,
        )
        return 1

    ok_png = rasterise(navigateur, args.scale)
    ok_pdf = print_pdf(navigateur)
    return 0 if ok_png and ok_pdf else 1


if __name__ == "__main__":
    sys.exit(main())
