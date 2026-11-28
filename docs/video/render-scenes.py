"""Rend les 20 séquences de la vidéo en images 1920x1080 avec ffmpeg.

Aucune capture d'écran : chaque scène est dessinée (fonds, filets, typographie)
directement par les filtres ffmpeg, ce qui garantit un rendu net au format vidéo
et reproductible sans navigateur.

Usage : python docs/video/render-scenes.py
Sortie : docs/video/stills/scene-01.png … scene-20.png
"""

import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
VIDEO = ROOT / "docs" / "video"
OUT = VIDEO / "stills"
TMP = VIDEO / "tmp" / "txt"
FFMPEG = ROOT / ".tools" / "bin" / "ffmpeg.exe"
TMP.mkdir(parents=True, exist_ok=True)

W, H = 1920, 1080

# Polices copiées dans tmp/fonts pour n'utiliser que des chemins relatifs dans
# les filtres ffmpeg (un « C: » dans un filtre est interprété comme séparateur).
FONT_SRC = Path("C:/Windows/Fonts")
FONT_DIR = VIDEO / "tmp" / "fonts"
FONT_DIR.mkdir(parents=True, exist_ok=True)
for _f in ("segoeui.ttf", "segoeuib.ttf", "segoeuil.ttf"):
    if not (FONT_DIR / _f).exists():
        shutil.copy(FONT_SRC / _f, FONT_DIR / _f)

REG = FONT_DIR / "segoeui.ttf"
BOLD = FONT_DIR / "segoeuib.ttf"
LIGHT = FONT_DIR / "segoeuil.ttf"

INK = "0x0b0b0d"
PAPER = "0xf2f1ee"
VIOLET = "0x141026"
ACCENT = "0x7c5cff"
GOLD = "0xffd166"
BAD = "0xff8f86"
MUTED_D = "0x9a9aa2"
MUTED_L = "0x6f6f76"

_txt_counter = [0]


def t(value: str) -> Path:
    """Écrit le texte dans un fichier : évite tout échappement dans le filtre."""
    _txt_counter[0] += 1
    path = TMP / f"{_txt_counter[0]:03d}.txt"
    path.write_text(value, encoding="utf-8", newline="\n")
    return path.relative_to(VIDEO)


def text(x, y, size, color, content, font=BOLD, line_spacing=None):
    opts = [
        f"fontfile='{font.relative_to(VIDEO).as_posix()}'",
        f"textfile='{t(content).as_posix()}'",
        f"fontcolor={color}",
        f"fontsize={size}",
        f"x={x}",
        f"y={y}",
        "expansion=none",
    ]
    if line_spacing:
        opts.append(f"line_spacing={line_spacing}")
    return "drawtext=" + ":".join(opts)


def box(x, y, w, h, color, thickness="fill"):
    return f"drawbox=x={x}:y={y}:w={w}:h={h}:color={color}@1:t={thickness}"


def build(scene: dict, idx: int, total: int) -> str:
    """Dessine la scène, encadrée par un habillage commun (en-tête, pied)."""
    filters = [f"color=c={scene['bg']}:s={W}x{H}:d=1[base]"]
    dark = scene["bg"] in (INK, VIOLET)
    muted = "0x7d7d8a" if dark else "0x8a8a90"
    rule = "0x2a2a30" if dark else "0xd8d6d0"

    # Portrait de l'auteur : superposé au fond, puis encadré d'un filet fin
    # pour se détacher du fond sombre.
    base = "base"
    src = 1
    photo = scene.get("photo")
    if photo:
        filters.append(
            f"[{src}:v]scale={photo['w']}:{photo['h']}:flags=lanczos,format=rgba[ph]"
        )
        filters.append(f"[base][ph]overlay={photo['x']}:{photo['y']}[bgp]")
        base = "bgp"
        src += 1

    # Documents en annexe : pages A4 réduites et posées côte à côte.
    for j, paper in enumerate(scene.get("papers", []), start=1):
        filters.append(
            f"[{src}:v]scale={paper['w']}:{paper['h']}:flags=lanczos[{paper['id']}]"
        )
        filters.append(
            f"[{base}][{paper['id']}]overlay={paper['x']}:{paper['y']}[bgp{j}]"
        )
        base = f"bgp{j}"
        src += 1

    parts = [
        text(96, 50, 22, muted, "ARGANIA COSMÉTIQUE  ·  EXP-2026-014", REG),
        text("w-text_w-96", 50, 22, muted, "AYMANE ROUCHDI  ·  ENCG SETTAT", REG),
        box(96, 94, 1728, 1, rule),
    ]
    if photo:
        parts.append(box(photo["x"] - 1, photo["y"] - 1, photo["w"] + 2, photo["h"] + 2, rule, 2))
    if scene.get("accentbar"):
        bar_y, bar_h = scene["accentbar"]
        parts.append(box(96, bar_y, 8, bar_h, ACCENT))
    for el in scene["elements"]:
        parts.append(el)
    parts += [
        box(96, 1006, 1728, 1, rule),
        text(96, 1024, 20, muted, "Chaîne IA export  ·  projet professionnel 2026", REG),
        text("w-text_w-96", 1024, 20, muted, f"{idx:02d} / {total:02d}", REG),
    ]
    chain = ",".join(parts)
    filters.append(f"[{base}]{chain}[out]")
    return ";".join(filters)


SCENES = []

# — 01 · accroche ---------------------------------------------------------
SCENES.append({
    "bg": INK,
    "accentbar": (346, 342),
    "elements": [
        text(140, 250, 34, MUTED_D, "CASABLANCA  ·  02 NOVEMBRE", REG),
        text(140, 330, 116, "0xf5f5f7", "Douze cents\nflacons quittent\nl'atelier.", BOLD, 6),
        text(140, 800, 40, "0xb9b9c2", "Sept métiers décident de leur sort.", LIGHT),
        box(140, 930, 1640, 2, "0x2a2a30"),
    ],
})

# — 02 · le coût du désordre ---------------------------------------------
SCENES.append({
    "bg": PAPER,
    "accentbar": (282, 196),
    "elements": [
        text(140, 170, 30, MUTED_L, "LE PROBLÈME", REG),
        text(140, 260, 92, "0x0b0b0d", "Seize heures pour\nun seul dossier.", BOLD, 4),
        text(140, 620, 54, "0x3a3a40", "6 % d'erreurs  ·  0 contrôle\navant diffusion", LIGHT, 10),
        box(1100, 300, 2, 520, "0xd8d6d0"),
        text(1180, 340, 96, ACCENT, "16 h", BOLD),
        text(1180, 470, 30, MUTED_L, "de production documentaire", REG),
        text(1180, 570, 96, ACCENT, "6 %", BOLD),
        text(1180, 700, 30, MUTED_L, "d'erreurs de calcul", REG),
        text(1180, 780, 96, ACCENT, "0", BOLD),
        text(1180, 900, 30, MUTED_L, "contrôle bloquant", REG),
    ],
})

# — 03 · l'opération ------------------------------------------------------
SCENES.append({
    "bg": VIOLET,
    "accentbar": (292, 116),
    "elements": [
        text(140, 180, 30, MUTED_D, "LE CAS  ·  EXP-2026-014", REG),
        text(140, 270, 104, "0xf5f5f7", "28 800 €", BOLD),
        text(140, 400, 44, "0xb9b9c2", "1 200 flacons d'huile d'argan bio", LIGHT),
        box(140, 520, 1640, 2, "0x33304a"),
        text(140, 580, 34, GOLD, "2 331 kg", BOLD),
        text(140, 640, 28, MUTED_D, "poids taxable retenu", REG),
        text(700, 580, 34, GOLD, "7", BOLD),
        text(700, 640, 28, MUTED_D, "livrables produits", REG),
        text(1100, 580, 34, GOLD, "FCA", BOLD),
        text(1100, 640, 28, MUTED_D, "Casablanca → Lyon", REG),
        box(140, 930, 1640, 2, "0x33304a"),
        text(140, 960, 28, "0x7d7d8a", "Données estimatives et fictives", REG),
    ],
})

# — 04 · le principe ------------------------------------------------------
SCENES.append({
    "bg": INK,
    "elements": [
        text(140, 150, 30, MUTED_D, "LA RÈGLE DU JEU", REG),
        text(140, 230, 96, "0xf5f5f7", "Trois couches.", BOLD),
        text(140, 360, 40, "0xb9b9c2", "Aucun chevauchement.", LIGHT),
        box(140, 470, 500, 3, ACCENT),
        text(140, 520, 44, "0xf5f5f7", "Les règles calculent", BOLD),
        text(140, 580, 28, MUTED_D, "18 formules · mêmes entrées,\nmêmes sorties", REG, 10),
        box(700, 470, 500, 3, ACCENT),
        text(700, 520, 44, "0xf5f5f7", "L'IA rédige", BOLD),
        text(700, 580, 28, MUTED_D, "7 consignes · commente,\nn'invente pas", REG, 10),
        box(1260, 470, 500, 3, ACCENT),
        text(1260, 520, 44, "0xf5f5f7", "L'humain décide", BOLD),
        text(1260, 580, 28, MUTED_D, "partenaire, visa,\npaiement, écarts", REG, 10),
        box(140, 930, 1640, 2, "0x2a2a30"),
        text(140, 960, 28, "0x6f6f76", "Le déterminisme là où l'erreur coûte cher", REG),
    ],
})

# — 05 · les sept étapes --------------------------------------------------
SCENES.append({
    "bg": PAPER,
    "elements": [
        text(140, 150, 30, MUTED_L, "LA CHAÎNE", REG),
        text(140, 230, 88, "0x0b0b0d", "Sept étapes, sept livrables.", BOLD),
        text(140, 352, 30, MUTED_L, "Une seule exécution, du fournisseur jusqu'à l'indicateur.", LIGHT),
    ] + [
        text(150 + i * 232, 452, 26, ACCENT, f"L{i}", BOLD)
        for i in range(7)
    ] + [
        text(150 + i * 232, 512, 30, "0x2a2a30", name, BOLD)
        for i, name in enumerate(
            ["Sourcing", "Conformité", "Logistique", "Douane", "Suivi", "Finance", "Performance"]
        )
    ] + [
        text(150 + i * 232, 580, 24, MUTED_L, val, REG)
        for i, val in enumerate(["93,5", "87,5 %", "2 501 €", "312 480", "17,8 h", "81,3 %", "50,2 %"])
    ] + [
        text(150 + i * 232, 634, 20, "0x8a8a90", liv, REG)
        for i, liv in enumerate([
            "classement", "checklist", "cotation", "déclaration",
            "alertes", "crédit doc.", "tableau de bord",
        ])
    ] + [
        box(150 + i * 220, 694, 190, 3, "0xd8d6d0") for i in range(7)
    ] + [
        box(140, 790, 1640, 2, "0xd8d6d0"),
        text(140, 828, 32, "0x3a3a40", "Chaque étape reçoit le travail de la précédente : aucune ressaisie.", LIGHT),
        text(140, 892, 28, MUTED_L, "Une règle non satisfaite arrête la chaîne avant le livrable.", LIGHT),
    ],
})

# — 06 · sourcing ---------------------------------------------------------
SCENES.append({
    "bg": VIOLET,
    "elements": [
        text(140, 150, 30, MUTED_D, "ÉTAPE 0  ·  SOURCING", REG),
        text(140, 230, 84, "0xf5f5f7", "Le classement est calculé.", BOLD),
        text(140, 330, 84, "0x8f7bff", "La décision est humaine.", BOLD),
        text(140, 500, 40, "0xf5f5f7", "Naturelle Distribution", REG),
        text(1500, 490, 56, GOLD, "93,5", BOLD),
        box(140, 560, 1300, 6, "0x7c5cff"),
        text(140, 610, 40, "0xf5f5f7", "Botanique & Compagnie", REG),
        text(1540, 600, 56, "0xb9b9c2", "84,1", BOLD),
        box(140, 670, 1170, 6, "0x4a3f7a"),
        text(140, 720, 40, "0xf5f5f7", "Maison du Levant", REG),
        text(1560, 710, 56, "0x8a8a95", "62,7", BOLD),
        box(140, 780, 870, 6, "0x4a3f7a"),
        box(140, 930, 1640, 2, "0x33304a"),
        text(140, 960, 26, "0x7d7d8a", "Six critères pondérés · 9,4 points d'écart", REG),
    ],
})

# — 07 · conformité et douane --------------------------------------------
SCENES.append({
    "bg": PAPER,
    "elements": [
        text(140, 150, 30, MUTED_L, "ÉTAPES 1 ET 3  ·  CONFORMITÉ ET DOUANE", REG),
        text(140, 230, 84, "0x0b0b0d", "Préparer un dossier.", BOLD),
        text(140, 330, 84, "0x6b5bd6", "Jamais déclarer.", BOLD),
        text(140, 500, 78, "0x0b0b0d", "312 480 MAD", BOLD),
        text(140, 600, 30, MUTED_L, "valeur en douane · 12 champs sur 16 exploitables", REG),
        text(140, 690, 30, MUTED_L, "8 obligations · 7 sourcées · 2 confirmées", REG),
        text(140, 830, 34, "0xa8261d", "Aucune déclaration déposée : dossier préparatoire.", BOLD),
        box(140, 930, 1640, 2, "0xd8d6d0"),
    ],
})

# — 08 · transport et suivi ----------------------------------------------
SCENES.append({
    "bg": INK,
    "elements": [
        text(140, 150, 30, MUTED_D, "ÉTAPES 2 ET 4  ·  TRANSPORT ET SUIVI", REG),
        text(140, 230, 90, "0xf5f5f7", "Deux cotations.", BOLD),
        text(140, 330, 90, "0x9d8cff", "Un écart qui compte.", BOLD),
        text(140, 500, 90, GOLD, "−117 €", BOLD),
        text(140, 600, 28, MUTED_D, "Atlas Freight 2 501,70 € contre 2 618,67 €", REG),
        text(900, 500, 90, "0xf5f5f7", "17,8 h", BOLD),
        text(900, 600, 28, MUTED_D, "de retard mesuré sur l'arrivée prévue", REG),
        box(140, 700, 1640, 2, "0x2a2a30"),
        text(140, 750, 34, "0xb9b9c2", "2 331 kg taxables · 3 alertes calculées, pas déclarées", LIGHT),
        text(140, 960, 26, "0x6f6f76", "Le retard est comparé, jamais raconté", REG),
    ],
})

# — 09 · finance et performance ------------------------------------------
SCENES.append({
    "bg": PAPER,
    "elements": [
        text(140, 150, 30, MUTED_L, "ÉTAPES 5 ET 6  ·  FINANCE ET PERFORMANCE", REG),
        text(140, 230, 90, "0x0b0b0d", "50,2 % de marge.", BOLD),
        text(140, 340, 40, MUTED_L, "14 459,80 € sur une opération de 28 800 €.", LIGHT),
        box(140, 470, 1640, 2, "0xd8d6d0"),
        text(140, 540, 34, "0x0b0b0d", "+1,2 %", BOLD),
        text(140, 600, 26, MUTED_L, "d'écart budgétaire", REG),
        text(700, 540, 34, "0x0b0b0d", "81,3 %", BOLD),
        text(700, 600, 26, MUTED_L, "d'exposition couverte", REG),
        text(1260, 540, 34, "0x0b0b0d", "72 €", BOLD),
        text(1260, 600, 26, MUTED_L, "coût du crédit documentaire", REG),
        text(140, 800, 30, MUTED_L, "Aucun paiement exécuté : la chaîne recommande, l'humain signe.", REG),
    ],
})

# — 10 · le garde-fou -----------------------------------------------------
SCENES.append({
    "bg": INK,
    "elements": [
        text(140, 150, 30, MUTED_D, "LE TEST", REG),
        text(140, 230, 104, "0xf5f5f7", "Cassons quelque chose.", BOLD),
        text(140, 400, 150, BAD, "110 %", BOLD),
        text(660, 470, 38, "0xb9b9c2", "de poids au lieu de 100", LIGHT),
        box(140, 660, 1640, 8, "0xff8f86"),
        text(140, 720, 40, "0xf5f5f7", "Le score n'est plus calculé. Aucun classement n'est diffusé.", REG),
        text(140, 810, 32, "0x9a9aa2", "Colisage incohérent → douane bloquée · doublon → ignoré", REG),
        box(140, 930, 1640, 2, "0x2a2a30"),
        text(140, 960, 26, "0x6f6f76", "La chaîne s'arrête au lieu d'inventer", REG),
    ],
})

# — 11 · automatisation ---------------------------------------------------
SCENES.append({
    "bg": VIOLET,
    "elements": [
        text(140, 150, 30, MUTED_D, "AUTOMATISATION", REG),
        text(140, 230, 88, "0xf5f5f7", "Le cockpit montre.", BOLD),
        text(140, 330, 88, "0x8f7bff", "L'orchestrateur pilote.", BOLD),
        text(140, 500, 44, "0xf5f5f7", "17 nœuds  ·  7 garde-fous  ·  1 validation", BOLD),
        text(140, 580, 30, MUTED_D, "Déclencheur → moteur → contrôle → sept étapes → dossier", REG),
        box(140, 660, 1640, 2, "0x33304a"),
        text(140, 710, 32, "0xb9b9c2", "Un seul chemin d'échec : la notification, et la règle en cause.", LIGHT),
        text(140, 960, 26, "0x7d7d8a", "API : POST /api/chain · GET /api/chain/:step", REG),
    ],
})

# — 12 · la preuve --------------------------------------------------------
SCENES.append({
    "bg": PAPER,
    "elements": [
        text(140, 150, 30, MUTED_L, "LA PREUVE", REG),
        text(140, 230, 90, "0x0b0b0d", "Chaque décision laisse une trace.", BOLD),
        text(140, 430, 120, "0x6b5bd6", "18", BOLD),
        text(140, 570, 28, MUTED_L, "règles numérotées", REG),
        text(620, 430, 120, "0x6b5bd6", "26", BOLD),
        text(620, 570, 28, MUTED_L, "entrées de journal", REG),
        text(1100, 430, 120, "0x6b5bd6", "< 1 s", BOLD),
        text(1100, 570, 28, MUTED_L, "pour tout régénérer", REG),
        box(140, 700, 1640, 2, "0xd8d6d0"),
        text(140, 750, 34, "0x3a3a40", "Même entrée, même sortie — à chaque exécution.", LIGHT),
    ],
})

# — 13 · conclusion ------------------------------------------------------
SCENES.append({
    "bg": INK,
    "elements": [
        text(140, 160, 30, MUTED_D, "CONCLUSION", REG),
        text(140, 300, 104, "0xf5f5f7", "Des règles.", BOLD),
        text(140, 430, 104, "0xf5f5f7", "Une IA bornée.", BOLD),
        text(140, 560, 104, "0x9d8cff", "Un humain qui décide.", BOLD),
        box(140, 780, 1640, 2, "0x2a2a30"),
        text(140, 820, 30, "0x6f6f76", "Données estimatives et fictives · aucun système officiel connecté", REG),
        text(140, 890, 26, "0x4d4d55", "Projet professionnel de fin de module · 2026", REG),
    ],
})

# — 14 · l'étude de marché ------------------------------------------------
SCENES.append({
    "bg": PAPER,
    "accentbar": (272, 190),
    "elements": [
        text(140, 170, 30, MUTED_L, "ÉTUDE DE MARCHÉ  ·  MAROC  →  FRANCE", REG),
        text(140, 250, 88, "0x0b0b0d", "Un marché étroit.", BOLD),
        text(140, 350, 88, "0x6b5bd6", "Une valeur élevée.", BOLD),
        text(140, 510, 96, ACCENT, "526 t", BOLD),
        text(140, 620, 26, MUTED_L, "exportées en 2025, contre 1 506 au plus haut", REG),
        text(740, 510, 96, ACCENT, "37 %", BOLD),
        text(740, 620, 26, MUTED_L, "de la France dans les exportations marocaines", REG),
        text(1340, 510, 96, ACCENT, "7,2 %", BOLD),
        text(1340, 620, 26, MUTED_L, "de croissance par an sur le marché marocain", REG),
        box(140, 720, 1640, 2, "0xd8d6d0"),
        text(140, 770, 44, "0x0b0b0d", "19 €/kg en vrac   ·   240 €/L en flacon fini", BOLD),
        text(140, 850, 30, "0x3a3a40", "Peu de volume, beaucoup de valeur, un acheteur exigeant.", LIGHT),
        text(140, 960, 24, MUTED_L, "Sources : Morocco Foodex, Import Promotion Desk, LesEco 2026, Mordor", REG),
    ],
})

# — 15 · les trois arbitrages --------------------------------------------
SCENES.append({
    "bg": VIOLET,
    "accentbar": (272, 180),
    "elements": [
        text(140, 170, 30, MUTED_D, "TRANSPORT  ·  ASSURANCE  ·  PAIEMENT", REG),
        text(140, 250, 84, "0xf5f5f7", "Ce que coûte la couverture.", BOLD),
        text(140, 345, 84, "0x9d8cff", "Ce qu'elle évite.", BOLD),
        box(140, 500, 3, 330, ACCENT),
        text(200, 500, 26, GOLD, "TRANSPORT", BOLD),
        text(200, 550, 60, "0xf5f5f7", "Routier groupé", BOLD),
        text(200, 630, 30, MUTED_D, "6 à 8 jours · 2 502 €", REG),
        text(200, 680, 26, "0x7d7d8a", "aérien +1 600 € · maritime +15 j", REG),
        text(200, 760, 26, "0xb9b9c2", "Le délai contractuel est tenu", REG),
        box(760, 500, 3, 330, ACCENT),
        text(820, 500, 26, GOLD, "ASSURANCE", BOLD),
        text(820, 550, 60, "0xf5f5f7", "Ad valorem", BOLD),
        text(820, 630, 30, MUTED_D, "0,35 % · 101 €", REG),
        text(820, 680, 26, "0x7d7d8a", "le transporteur plafonne à 18 %", REG),
        text(820, 760, 26, "0xb9b9c2", "23 500 € resteraient à charge", REG),
        box(1380, 500, 3, 330, ACCENT),
        text(1440, 500, 26, GOLD, "PAIEMENT", BOLD),
        text(1440, 550, 60, "0xf5f5f7", "Crédit doc.", BOLD),
        text(1440, 630, 30, MUTED_D, "0,25 % · 72 €", REG),
        text(1440, 680, 26, "0x7d7d8a", "0,36 % de l'exposition", REG),
        text(1440, 760, 26, "0xb9b9c2", "garantie de la banque", REG),
        box(140, 930, 1640, 2, "0x33304a"),
        text(140, 960, 26, "0x7d7d8a", "Trois choix, un seul raisonnement : un coût certain contre une perte possible", REG),
    ],
})

# — 16 · bonjour, présentation de l'auteur -------------------------------
SCENES.append({
    "bg": INK,
    "accentbar": (256, 134),
    "photo": {"x": 1180, "y": 150, "w": 600, "h": 800},
    "elements": [
        text(140, 170, 30, MUTED_D, "PRÉSENTATION", REG),
        text(140, 230, 124, "0xf5f5f7", "Bonjour.", BOLD),
        text(140, 400, 54, "0xb9b9c2", "Je suis Aymane Rouchdi.", LIGHT),
        text(140, 484, 28, MUTED_D, "ENCG Settat  ·  Apogée 24010384", REG),
        box(140, 546, 960, 2, "0x2a2a30"),
        text(140, 584, 34, GOLD, "Chaîne IA export — EXP-2026-014", BOLD),
        text(140, 636, 26, MUTED_D, "Projet professionnel de fin de module  ·  2026", REG),
        text(140, 706, 30, "0x8b8b93", "Le problème, la méthode, la preuve : six minutes.", LIGHT),
    ],
})

# — 17 · merci, à bientôt, dépôt GitHub -----------------------------------
SCENES.append({
    "bg": VIOLET,
    "accentbar": (272, 148),
    "photo": {"x": 1240, "y": 170, "w": 540, "h": 720},
    "elements": [
        text(140, 170, 30, MUTED_D, "MERCI", REG),
        text(140, 246, 132, "0xf5f5f7", "Merci.", BOLD),
        text(140, 434, 78, "0x9d8cff", "À bientôt.", BOLD),
        box(140, 560, 980, 2, "0x33304a"),
        text(140, 598, 40, "0xf5f5f7", "Aymane Rouchdi", BOLD),
        text(140, 656, 26, MUTED_D, "ENCG Settat  ·  Apogée 24010384", REG),
        text(140, 704, 26, "0x9a9aa2", "EXP-2026-014  ·  Argania Cosmétique  ·  Casablanca → Lyon", REG),
        text(140, 762, 26, "0x9a9aa2", "Des règles. Une IA bornée. Un humain qui décide.", LIGHT),
        box(140, 824, 980, 2, "0x33304a"),
        text(140, 852, 22, MUTED_D, "CODE, DONNÉES ET DOCUMENTATION", REG),
        text(140, 890, 36, GOLD, "github.com/rouchdi-tech/Argania-export", BOLD),
    ],
})

# — 18 · documentation et dépôt -------------------------------------------
SCENES.append({
    "bg": INK,
    "accentbar": (246, 108),
    "elements": [
        text(140, 170, 30, MUTED_D, "DOCUMENTATION", REG),
        text(140, 226, 84, "0xf5f5f7", "Chaque chiffre a sa source.", BOLD),
        text(140, 340, 30, "0x8b8b93", "Le dossier, l'étude, le guide et les diapositives accompagnent la vidéo.", LIGHT),
        box(140, 420, 1640, 2, "0x2a2a30"),
        text(140, 460, 24, GOLD, "DOSSIER, ÉTUDE ET SUPPORTS", BOLD),
        text(140, 512, 27, "0xb9b9c2", "Dossier professionnel — synthèse, preuves, annexes", REG),
        text(140, 566, 27, "0xb9b9c2", "Étude de marché sourcée — 526 t, 37 % pour la France", REG),
        text(140, 620, 27, "0xb9b9c2", "Guide de démonstration — le parcours en six minutes", REG),
        text(140, 674, 27, "0xb9b9c2", "Présentation — vingt-cinq diapositives imprimables", REG),
        text(140, 728, 27, "0xb9b9c2", "Sept livrables — rapport, cartographie, jeux de données", REG),
        box(1010, 452, 2, 330, "0x2a2a30"),
        text(1070, 460, 24, GOLD, "DÉPÔT GITHUB", BOLD),
        text(1070, 512, 32, "0xf5f5f7", "github.com/rouchdi-tech/Argania-export", BOLD),
        text(1070, 566, 27, "0xb9b9c2", "Le code, les données, les livrables et cette vidéo", REG),
        text(1070, 614, 27, "0x9a9aa2", "Un historique daté : chaque version est traçable", REG),
        text(1070, 662, 27, "0x9a9aa2", "README à la racine : reconstruire la vidéo pas à pas", REG),
        box(140, 930, 1640, 2, "0x2a2a30"),
        text(140, 960, 26, "0x7d7d8a", "La vidéo raconte ; la documentation permet de vérifier, puis de refaire.", REG),
    ],
})

# — 19 · les pièces du dossier ---------------------------------------------
SCENES.append({
    "bg": INK,
    "accentbar": (246, 108),
    "papers": [
        {"id": "p1", "fichier": "../dossier-export/annexes/01-DUM-declaration-douane.png",
         "x": 157, "y": 392, "w": 286, "h": 404},
        {"id": "p2", "fichier": "../dossier-export/annexes/02-facture.png",
         "x": 487, "y": 392, "w": 286, "h": 404},
        {"id": "p3", "fichier": "../dossier-export/annexes/03-cmr-lettre-de-voiture.png",
         "x": 817, "y": 392, "w": 286, "h": 404},
        {"id": "p4", "fichier": "../dossier-export/annexes/04-liste-de-colisage.png",
         "x": 1147, "y": 392, "w": 286, "h": 404},
        {"id": "p5", "fichier": "../dossier-export/annexes/05-certificat-onssa.png",
         "x": 1477, "y": 392, "w": 286, "h": 404},
    ],
    "elements": [
        text(140, 150, 30, MUTED_D, "ANNEXES  ·  LES PIÈCES DU DOSSIER", REG),
        text(140, 226, 76, "0xf5f5f7", "Cinq pièces, un seul jeu de données.", BOLD),
        text(140, 330, 28, "0x8b8b93", "Déclaration, facture, transport, colisage, certificat sanitaire : les modèles de l'opération.", LIGHT),
        text(157, 836, 21, GOLD, "01  ·  DUM", BOLD),
        text(157, 870, 20, "0xb9b9c2", "Déclaration en douane", REG),
        text(487, 836, 21, GOLD, "02  ·  FACTURE", BOLD),
        text(487, 870, 20, "0xb9b9c2", "28 800 €  ·  TVA 0 %", REG),
        text(817, 836, 21, GOLD, "03  ·  CMR", BOLD),
        text(817, 870, 20, "0xb9b9c2", "Casablanca → Lyon", REG),
        text(1147, 836, 21, GOLD, "04  ·  COLISAGE", BOLD),
        text(1147, 870, 20, "0xb9b9c2", "1 200 flacons  ·  5 palettes", REG),
        text(1477, 836, 21, GOLD, "05  ·  ONSSA", BOLD),
        text(1477, 870, 20, "0xb9b9c2", "Certificat sanitaire", REG),
        text(140, 950, 26, "0x7d7d8a", "Ce qui est facturé est ce qui est transporté ; ce qui est transporté est ce qui est déclaré.", REG),
    ],
})


# — 20 · amélioration continue (clôture, avant les remerciements) ----------
SCENES.append({
    "bg": VIOLET,
    "accentbar": (250, 300),
    "elements": [
        text(140, 150, 30, MUTED_D, "LA SUITE  ·  AMÉLIORATION CONTINUE", REG),
        text(140, 226, 84, "0xf5f5f7", "Ce projet ne s'arrête pas.", BOLD),
        text(140, 330, 84, "0x9d8cff", "Il s'ajuste, version après version.", BOLD),
        box(140, 470, 1640, 2, "0x33304a"),
        text(140, 510, 24, GOLD, "CE QUI EST STABLE", BOLD),
        text(140, 552, 26, "0xb9b9c2", "Un identifiant unique", REG),
        text(140, 594, 26, "0xb9b9c2", "Des règles qui calculent", REG),
        text(140, 636, 26, "0xb9b9c2", "Un journal qui trace", REG),
        text(660, 510, 24, GOLD, "CE QU'ON AJUSTE", BOLD),
        text(660, 552, 26, "0xb9b9c2", "Un scénario, un seuil", REG),
        text(660, 594, 26, "0xb9b9c2", "Un graphique, un texte", REG),
        text(660, 636, 26, "0xb9b9c2", "Un livrable, un contrôle", REG),
        text(1180, 510, 24, GOLD, "CE QUI VIENT", BOLD),
        text(1180, 552, 26, "0xb9b9c2", "Nouveaux cas perturbés", REG),
        text(1180, 594, 26, "0xb9b9c2", "Autres marchés, autres flux", REG),
        text(1180, 636, 26, "0xb9b9c2", "Chaque écart mesuré", REG),
        box(140, 720, 1640, 2, "0x33304a"),
        text(140, 762, 40, "0xf5f5f7", "Une version, un commit : l'écart entre deux états est visible.", BOLD),
        text(140, 830, 28, "0x9a9aa2", "Rien n'est figé. Ce qui était juste hier devient perfectible demain — et c'est vérifiable.", LIGHT),
        box(140, 930, 1640, 2, "0x33304a"),
        text(140, 960, 26, "0x7d7d8a", "L'amélioration continue n'est pas une promesse : c'est une méthode de travail.", REG),
    ],
})

def main() -> None:
    TMP.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    if not FFMPEG.exists():
        raise SystemExit(f"ffmpeg introuvable : {FFMPEG}")

    # Numérotation des pages : l'ordre de la vidéo (script.json), pas l'ordre
    # de dessin des scènes — la scène 14 est la troisième de la vidéo.
    plan = VIDEO / "script.json"
    num, total = {}, len(SCENES)
    if plan.exists():
        segs = json.loads(plan.read_text(encoding="utf-8"))["segments"]
        total = len(segs)
        for pos, seg in enumerate(segs, start=1):
            num.setdefault(int(seg["scene"]), pos)

    for i, scene in enumerate(SCENES, start=1):
        graph = build(scene, num.get(i, i), total)
        target = OUT / f"scene-{i:02d}.png"
        cmd = [
            str(FFMPEG), "-y", "-v", "error",
            "-f", "lavfi", "-i", f"color=c={scene['bg']}:s={W}x{H}:d=1",
        ]
        if scene.get("photo"):
            cmd += ["-i", f"assets/{scene['photo'].get('fichier', 'auteur.png')}"]
        for paper in scene.get("papers", []):
            cmd += ["-i", paper["fichier"]]
        cmd += [
            "-filter_complex", graph.replace("[base]null", "[base]null[out]"),
            "-map", "[out]", "-frames:v", "1",
            target.relative_to(VIDEO).as_posix(),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, cwd=VIDEO)
        if proc.returncode != 0:
            sys.stderr.write(proc.stderr[-1200:])
            raise SystemExit(f"échec du rendu de la scène {i}")
        print(f"scene-{i:02d}.png  →  {target.stat().st_size // 1024} Ko")


if __name__ == "__main__":
    main()
