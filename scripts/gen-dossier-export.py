"""Génère le dossier d'export EXP-2026-014 en PDF (21 pages).

Usage : python scripts/gen-dossier-export.py
Sortie : docs/dossier-export/DOSSIER-EXPORT-Argania.pdf

Dépendance : reportlab (pip install reportlab)
"""

from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm, mm
from reportlab.graphics.shapes import Drawing, Line, Polygon, Rect, String
from reportlab.platypus import (
    BaseDocTemplate, Frame, Image, KeepTogether, NextPageTemplate, PageBreak,
    PageTemplate, Paragraph, Spacer, Table, TableStyle,
)

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "docs" / "dossier-export"
ANNEX_DIR = OUT_DIR / "annexes"
PRODUCT = ROOT / "docs" / "produit" / "images" / "01-flacon-hero.png"
PDF = OUT_DIR / "DOSSIER-EXPORT-Argania.pdf"
PAGES = 21

VIOLET = colors.HexColor("#742774")
VIOLET_DARK = colors.HexColor("#4a1950")
VIOLET_SOFT = colors.HexColor("#ede7f3")
INK = colors.HexColor("#1e1b2e")
MUTED = colors.HexColor("#6b6b7b")
BORDER = colors.HexColor("#e8e6ef")
GOLD = colors.HexColor("#b8860b")
GREEN = colors.HexColor("#0e9f6e")
RED = colors.HexColor("#d83b01")
BLUE = colors.HexColor("#3b6fd4")

W, H = A4
M = 20 * mm

# ---------------------------------------------------------------- données
OPERATION = [
    ("Référence opération", "EXP-2026-014"),
    ("Exportateur", "Argania Cosmétique SARL — Casablanca (Aïn Sebaâ), Maroc"),
    ("Acheteur", "Botanique & Co — Lyon, France"),
    ("Produit", "Huile d'argan cosmétique bio — flacon verre ambré 100 ml"),
    ("Quantité", "1 200 flacons · 100 cartons · 5 palettes"),
    ("Poids / volume", "2 331 kg taxables · brut 500 kg · net 360 kg · 7 m³"),
    ("Valeur commerciale", "28 800,00 EUR (24,00 EUR / flacon)"),
    ("Valeur en douane", "312 480 MAD (1 EUR = 10,85 MAD)"),
    ("Incoterm", "FCA Casablanca — Incoterms® 2020"),
    ("Transport", "Groupage routier : Casablanca → Tanger Med → Algeciras → Lyon"),
    ("Départ / ETA", "02/11/2026 · arrivée prévue 09/11/2026"),
    ("Paiement", "30 % à la commande · 70 % crédit documentaire irrévocable confirmé à vue"),
]

PRODUIT = [
    ("Dénomination", "Huile d'argan cosmétique bio"),
    ("INCI", "ARGANIA SPINOSA KERNEL OIL"),
    ("Format", "Flacon verre ambré 100 ml + compte-gouttes 18 mm"),
    ("Origine", "Maroc — coopérative partenaire d'Essaouira"),
    ("Procédé", "Pressage à froid, filtration, conditionnement"),
    ("Bio", "Oui — certificat à confirmer selon le référentiel acheteur"),
    ("Conditionnement", "12 flacons / carton · 20 cartons / palette · 5 palettes"),
    ("Masse / volume", "0,30 kg par flacon · 7 m³ au total"),
    ("Traçabilité", "Code lot LOT-AR-2026-014 (flacon + carton)"),
]

ETAPES = [
    ("1", "Confirmer la commande et la facture proforma",
     "Facture proforma", "Exportateur, acheteur",
     "Verrouiller quantité, prix, Incoterm et délai avant de produire.", "Annexe 2 — Facture"),
    ("2", "Domicilier l'opération et obtenir le titre d'exportation",
     "Engagement de change", "Exportateur, banque",
     "La domiciliation conditionne le rapatriement des devises.", "—"),
    ("3", "Produire, contrôler et faire analyser le lot",
     "Certificat d'analyse, FDS", "Exportateur, laboratoire",
     "Traçabilité du lot : analyses physico-chimiques et FDS à jour.", "—"),
    ("4", "Obtenir le certificat bio du lot",
     "Certificat bio", "Organisme certificateur",
     "Le référentiel bio doit être accepté par l'acheteur UE.", "—"),
    ("5", "Réunir les pièces de conformité cosmétique UE",
     "CPNP, DIP, CPSR", "Personne responsable UE",
     "Notification CPNP et évaluation de sécurité avant mise sur le marché.", "—"),
    ("6", "Emballer, palettiser et peser",
     "Liste de colisage, NIMP-15", "Exportateur",
     "Marquage NIMP-15 obligatoire pour les palettes bois.", "Annexe 4 — Liste de colisage"),
    ("7", "Émettre la facture et souscrire l'assurance",
     "Facture, assurance", "Exportateur, assureur",
     "Couverture ad valorem : le transporteur plafonne sa responsabilité.", "Annexe 2 — Facture"),
    ("8", "Déposer la DUM et demander l'EUR.1",
     "DUM, EUR.1", "Déclarant, douane",
     "EUR.1 ouvre la préférence tarifaire UE-Maroc ; DUM = déclaration export.", "Annexe 1 — DUM"),
    ("9", "Remettre la marchandise au transporteur",
     "Titre de transport", "Transporteur",
     "Le titre de transport matérialise la remise et le transfert FCA.", "Annexe 3 — Lettre de voiture (CMR)"),
    ("10", "Envoyer les originaux à l'acheteur",
     "Dossier complet", "Exportateur",
           "Originaux (CMR, EUR.1, facture, certificats) exigés par la banque.", "—"),
    ("11", "Suivre le paiement et le rapatriement des devises",
     "Engagement de change", "Exportateur, banque",
     "Clôturer l'engagement de change dans les délais réglementaires.", "—"),
]

RECAP = [
    ("Facture proforma", "Exportateur", "1", "Acheteur"),
    ("Engagement de change", "Exportateur", "2 · 11", "Banque"),
    ("Certificat d'analyse, FDS", "Laboratoire", "3", "Acheteur, douane"),
    ("Certificat bio", "Organisme certificateur", "4", "Acheteur"),
    ("CPNP, DIP, CPSR", "Personne responsable UE", "5", "Autorités UE"),
    ("Liste de colisage, NIMP-15", "Exportateur", "6", "Transporteur, douane"),
    ("Facture, assurance", "Exportateur, assureur", "7", "Acheteur, banque"),
    ("DUM, EUR.1", "Déclarant, douane", "8", "Douane, acheteur"),
    ("Titre de transport", "Transporteur", "9", "Acheteur, banque"),
    ("Dossier complet", "Exportateur", "10", "Banque, acheteur"),
]

RISQUES = [
            ("R1", "Retard de transport", 2, 4),
    ("R2", "Perte totale cargaison", 1, 5),
    ("R3", "Non-paiement acheteur", 2, 5),
    ("R4", "Non-conformité réglementaire", 2, 4),
    ("R5", "Contrefaçon / origine", 3, 3),
    ("R6", "Rupture de charge", 2, 3),
    ("R7", "Variation de change", 2, 2),
    ("R8", "Défaut d'étiquetage", 1, 3),
    ("R9", "Grève / blocage portuaire", 2, 4),
    ("R10", "Défaut de documentation", 2, 4),
]

CONFORMITE = [
    ("Notification CPNP", "Dossier CPNP", "Personne responsable UE", "À préparer"),
    ("Dossier d'information produit (DIP)", "DIP complet", "Argania / responsable UE", "À préparer"),
    ("Évaluation de sécurité (CPSR)", "CPSR signé", "Évaluateur sécurité", "À préparer"),
    ("Certificat bio", "Certificat bio", "Organisme certificateur", "À obtenir"),
    ("Déclaration export", "DUM", "Déclarant en douane", "À déposer"),
    ("Préférence tarifaire", "EUR.1", "Douane marocaine", "À demander"),
    ("Emballage bois", "Marquage NIMP-15", "Exportateur", "Conforme"),
    ("Fiche de données de sécurité", "FDS", "Laboratoire", "À jour"),
    ("Étiquetage cosmétique", "INCI, PAO, lot", "Exportateur", "Conforme"),
    ("Assurance transport", "Police ad valorem", "Assureur", "À souscrire"),
]

GLOSSAIRE = [
    ("DUM", "Déclaration Unique de Marchandises : déclaration en douane à l'export."),
    ("EUR.1", "Certificat d'origine ouvrant la préférence tarifaire UE-Maroc."),
    ("CPNP", "Cosmetic Products Notification Portal : notification UE des cosmétiques."),
    ("DIP", "Dossier d'information produit exigé par le règlement (CE) 1223/2009."),
    ("CPSR", "Cosmetic Product Safety Report : évaluation de sécurité du produit."),
    ("FCA", "Free Carrier : l'exportateur remet la marchandise au transporteur désigné."),
    ("NIMP-15", "Norme de traitement des emballages bois (marquage HT)."),
         ("CMR", "Lettre de voiture routière internationale : preuve du contrat de transport et de la remise au transporteur."),
    ("LC", "Lettre de crédit (crédit documentaire) : garantie de paiement bancaire."),
    ("ONSSA", "Office national de sécurité sanitaire des produits alimentaires : "
     "délivre le certificat sanitaire à l'export."),
    ("BAF", "Bunker Adjustment Factor : surcharge carburant du fret maritime."),
]

# ---------------------------------------------------------------- styles
ss = getSampleStyleSheet()
S = {
    "h1": ParagraphStyle("h1", parent=ss["Heading1"], fontName="Helvetica-Bold",
                         fontSize=17, leading=21, textColor=VIOLET_DARK,
                         spaceBefore=0, spaceAfter=8),
    "h2": ParagraphStyle("h2", parent=ss["Heading2"], fontName="Helvetica-Bold",
                         fontSize=11.5, leading=14, textColor=VIOLET,
                         spaceBefore=10, spaceAfter=4),
    "h3": ParagraphStyle("h3", parent=ss["Heading3"], fontName="Helvetica-Bold",
                         fontSize=9.6, leading=12, textColor=VIOLET_DARK,
                         spaceBefore=6, spaceAfter=2),
    "body": ParagraphStyle("body", parent=ss["BodyText"], fontName="Helvetica",
                           fontSize=9.4, leading=13.2, textColor=INK,
                           spaceAfter=6, alignment=TA_LEFT),
    "lead": ParagraphStyle("lead", parent=ss["BodyText"], fontName="Helvetica",
                           fontSize=10.4, leading=15, textColor=INK, spaceAfter=8),
    "small": ParagraphStyle("small", parent=ss["BodyText"], fontName="Helvetica",
                            fontSize=8, leading=10.8, textColor=MUTED),
    "cell": ParagraphStyle("cell", parent=ss["BodyText"], fontName="Helvetica",
                           fontSize=8.2, leading=10.3, textColor=INK),
    "cellb": ParagraphStyle("cellb", parent=ss["BodyText"], fontName="Helvetica-Bold",
                            fontSize=8.2, leading=10.3, textColor=INK),
    "head": ParagraphStyle("head", parent=ss["BodyText"], fontName="Helvetica-Bold",
                           fontSize=7.9, leading=9.8, textColor=colors.white),
    "cap": ParagraphStyle("cap", parent=ss["BodyText"], fontName="Helvetica-Bold",
                          fontSize=9.6, leading=12, textColor=VIOLET_DARK,
                          spaceBefore=4, spaceAfter=2),
    "fig": ParagraphStyle("fig", parent=ss["BodyText"], fontName="Helvetica-Oblique",
                          fontSize=7.6, leading=9.6, textColor=MUTED,
                          spaceBefore=2, spaceAfter=6),
    "kpi_v": ParagraphStyle("kv", parent=ss["BodyText"], fontName="Helvetica-Bold",
                            fontSize=16, leading=18, textColor=VIOLET_DARK),
    "kpi_l": ParagraphStyle("kl", parent=ss["BodyText"], fontName="Helvetica",
                            fontSize=7, leading=8.6, textColor=MUTED),
}


def cell(text, bold=False):
    return Paragraph(text, S["cellb"] if bold else S["cell"])


def head(text):
    return Paragraph(text, S["head"])


def fmt(v, dec=0):
    s = f"{v:,.{dec}f}"
    return s.replace(",", " ").replace(".", ",")


# ---------------------------------------------------------------- figures
def hbar(items, width=470, row=21, label_w=118):
    n = len(items)
    h = n * row + 4
    d = Drawing(width, h)
    maxv = max(v for _, v, _ in items) or 1
    bar_w = width - label_w - 86
    for i, (label, val, color) in enumerate(items):
        y = h - 6 - (i + 1) * row + 6
        d.add(String(label_w - 6, y + 2, label, fontSize=7.3, textAnchor="end", fillColor=INK))
        w = bar_w * val / maxv
        d.add(Rect(label_w, y, max(w, 2), 10, fillColor=color, strokeColor=None))
        dec = 2
        d.add(String(label_w + max(w, 2) + 5, y + 2, fmt(val, dec),
                     fontSize=7.3, fillColor=INK))
    return d


def column_chart(items, width=470, height=185, unit="EUR"):
    d = Drawing(width, height)
    base_y = 30
    plot_h = height - 56
    n = len(items)
    slot = width / n
    maxv = max(v for _, v, _ in items) or 1
    d.add(Line(8, base_y, width - 8, base_y, strokeColor=BORDER, strokeWidth=0.8))
    for i, (label, val, color) in enumerate(items):
        bh = plot_h * val / maxv
        bw = slot * 0.46
        x = i * slot + (slot - bw) / 2
        d.add(Rect(x, base_y, bw, bh, fillColor=color, strokeColor=None))
        d.add(String(x + bw / 2, base_y + bh + 6, fmt(val, 0), fontSize=7.4,
                     textAnchor="middle", fillColor=INK))
        d.add(String(x + bw / 2, base_y - 13, label, fontSize=7, textAnchor="middle",
                     fillColor=MUTED))
    return d


def gauges(items, width=470, row=26):
    h = len(items) * row
    d = Drawing(width, h)
    for i, (label, val, color) in enumerate(items):
        y = h - (i + 1) * row + 8
        d.add(String(0, y + 6, label, fontSize=7.6, fillColor=INK))
        d.add(Rect(150, y + 4, 250, 8, fillColor=colors.HexColor("#eef0f4"), strokeColor=None))
        d.add(Rect(150, y + 4, 250 * val / 100, 8, fillColor=color, strokeColor=None))
        d.add(String(410, y + 3, f"{val:.1f} %".replace(".", ","), fontSize=7.6, fillColor=INK))
    return d


def timeline(milestones, width=470, height=150):
    d = Drawing(width, height)
    axis_y = 78
    x0, x1 = 26, width - 26
    d.add(Line(x0, axis_y, x1, axis_y, strokeColor=VIOLET, strokeWidth=1.5))
    n = len(milestones)
    step = (x1 - x0) / (n - 1)
    for i, (date, label) in enumerate(milestones):
        x = x0 + i * step
        d.add(Polygon([x, axis_y + 6, x - 4.5, axis_y - 2, x + 4.5, axis_y - 2],
                      fillColor=VIOLET, strokeColor=None))
        d.add(String(x, axis_y + 14, date, fontSize=7.1, textAnchor="middle", fillColor=VIOLET))
        d.add(String(x, axis_y - 18, label, fontSize=6.9, textAnchor="middle", fillColor=INK))
    return d


def kpi_cards(items):
    cells = []
    for value, label in items:
        inner = Table([[Paragraph(value, S["kpi_v"])], [Paragraph(label, S["kpi_l"])]],
                      colWidths=[3.85 * cm])
        inner.setStyle(TableStyle([
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
        ]))
        cells.append(inner)
    t = Table([cells], colWidths=[(W - 2 * M) / len(items)] * len(items))
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), VIOLET_SOFT),
        ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor("#d9c7e4")),
        ("INNERGRID", (0, 0), (-1, -1), 0.6, colors.white),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    return t


def data_table(rows, widths, head_row=True, extra=None):
    t = Table(rows, colWidths=widths, repeatRows=1 if head_row else 0)
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), VIOLET) if head_row else ("BACKGROUND", (0, 0), (-1, -1), colors.white),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 4.4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4.4),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("ROWBACKGROUNDS", (0, 1 if head_row else 0), (-1, -1),
         [colors.white, colors.HexColor("#faf9fc")]),
        ("LINEBELOW", (0, 1 if head_row else 0), (-1, -1), 0.4, BORDER),
    ]
    if extra:
        style += extra
    t.setStyle(TableStyle(style))
    return t


def boxed(text, fill=VIOLET_SOFT, border=colors.HexColor("#d9c7e4"), size="body"):
    t = Table([[Paragraph(text, S[size])]], colWidths=[W - 2 * M])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), fill),
        ("BOX", (0, 0), (-1, -1), 0.6, border),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    return t


# ---------------------------------------------------------------- canvas
def draw_cover(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(VIOLET)
    canvas.rect(0, H - 10.4 * cm, W, 10.4 * cm, stroke=0, fill=1)
    canvas.setFillColor(VIOLET_DARK)
    canvas.rect(0, H - 10.7 * cm, W, 0.3 * cm, stroke=0, fill=1)

    canvas.setFillColor(colors.HexColor("#d9b8e6"))
    canvas.setFont("Helvetica-Bold", 9.5)
    canvas.drawString(M, H - 2.2 * cm, "ARGANIA COSMÉTIQUE SARL  ·  CASABLANCA → LYON")

    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica-Bold", 38)
    canvas.drawString(M, H - 4.9 * cm, "DOSSIER")
    canvas.drawString(M, H - 6.4 * cm, "D'EXPORT")

    canvas.setFillColor(colors.HexColor("#f0e6f6"))
    canvas.setFont("Helvetica", 14.5)
    canvas.drawString(M, H - 7.9 * cm, "Opération EXP-2026-014")
    canvas.setFont("Helvetica", 10)
    canvas.drawString(M, H - 8.6 * cm,
                      "Huile d'argan cosmétique bio · 1 200 flacons · 28 800 EUR · FCA Casablanca")

    canvas.setFillColor(colors.HexColor("#e7d6f0"))
    canvas.setFont("Helvetica-Oblique", 9.5)
    canvas.drawString(M, H - 9.7 * cm,
                      "Catalogue de valeur, chaîne documentaire et analyse de l'opération")

    y = H - 12.6 * cm
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 10.5)
    canvas.drawString(M, y, "Ce que contient ce dossier")
    canvas.setFont("Helvetica", 9)
    canvas.setFillColor(MUTED)
    for i, ln in enumerate([
        "Résumé exécutif et fiche de l'opération EXP-2026-014.",
        "Catalogue de valeur : produit, marché, arbitrages et structure de coûts.",
        "Chaîne documentaire en 11 étapes, chronologie, KPI, risques et conformité.",
        "Cinq documents types remplis (DUM, facture, CMR, colisage, certificat ONSSA).",
    ]):
        canvas.drawString(M, y - 0.62 * cm - i * 0.5 * cm, "•  " + ln)

    canvas.setStrokeColor(BORDER)
    canvas.setLineWidth(1)
    canvas.line(M, 4.6 * cm, W - M, 4.6 * cm)

    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 11)
    canvas.drawString(M, 3.7 * cm, "AYMANE ROUCHDI")
    canvas.setFont("Helvetica", 9.3)
    canvas.setFillColor(MUTED)
    canvas.drawString(M, 3.15 * cm, "Apogée 24010384 — ENCG SETTAT")
    canvas.drawString(M, 2.65 * cm, "Projet professionnel de fin de module · 2026")

    canvas.setFillColor(VIOLET_SOFT)
    canvas.roundRect(W - M - 3.3 * cm, 2.55 * cm, 3.3 * cm, 1.7 * cm, 0.25 * cm, stroke=0, fill=1)
    canvas.setFillColor(VIOLET)
    canvas.setFont("Helvetica-Bold", 7.4)
    canvas.drawCentredString(W - M - 1.65 * cm, 3.72 * cm, "RÉFÉRENCE")
    canvas.setFont("Helvetica-Bold", 10.5)
    canvas.drawCentredString(W - M - 1.65 * cm, 3.15 * cm, "EXP-2026-014")
    canvas.setFont("Helvetica", 6.8)
    canvas.setFillColor(MUTED)
    canvas.drawCentredString(W - M - 1.65 * cm, 2.78 * cm, "Novembre 2026")

    canvas.setFillColor(colors.HexColor("#c9c7d2"))
    canvas.setFont("Helvetica", 7)
    canvas.drawString(M, 1.55 * cm,
                      f"Données estimatives et fictives · document de préparation · {PAGES} pages")
    canvas.restoreState()


def draw_page(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(VIOLET)
    canvas.rect(0, H - 1.05 * cm, W, 1.05 * cm, stroke=0, fill=1)
    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica-Bold", 7.8)
    canvas.drawString(M, H - 0.72 * cm, "DOSSIER D'EXPORT")
    canvas.setFont("Helvetica", 7.8)
    canvas.drawRightString(W - M, H - 0.72 * cm, "EXP-2026-014 · Argania Cosmétique")

    canvas.setStrokeColor(BORDER)
    canvas.setLineWidth(0.7)
    canvas.line(M, 1.45 * cm, W - M, 1.45 * cm)
    canvas.setFillColor(MUTED)
    canvas.setFont("Helvetica", 7.4)
    canvas.drawString(M, 1.05 * cm, "AYMANE ROUCHDI · Apogée 24010384 · ENCG SETTAT")
    canvas.setFont("Helvetica-Bold", 7.4)
    canvas.drawRightString(W - M, 1.05 * cm, f"Page {canvas.getPageNumber()} / {PAGES}")
    canvas.restoreState()


# ---------------------------------------------------------------- pages
def page_sommaire():
    s = [Paragraph("Sommaire", S["h1"])]
    s.append(Paragraph(
        "Un dossier de vingt et une pages, construit comme un catalogue de valeur : "
        "d'abord la démonstration économique, puis la chaîne documentaire, enfin "
        "les preuves et les documents.", S["lead"]))
    s.append(Spacer(1, 4))
    s.append(kpi_cards([
        ("28 800 €", "Valeur de l'opération"),
        ("1 200", "Flacons exportés"),
        ("50,2 %", "Marge nette"),
        ("11", "Étapes documentaires"),
        ("5", "Annexes types"),
    ]))
    s.append(Spacer(1, 12))

    rows = [[head(""), head("Section"), head("Contenu")]]
    sections = [
        ("1", "Fiche de l'opération", "Parties, produit, valeurs, Incoterm, paiement"),
        ("2", "Le produit — catalogue de valeur", "Identité, conditionnement, arguments de valeur"),
        ("3", "Marché & valorisation", "Volumes, destination, valeur au kilo et au litre"),
        ("4", "Les trois arbitrages", "Transport, assurance, paiement : coût contre risque"),
        ("5", "Coûts & valeur", "Structure de coûts, coût de revient, marge"),
        ("6", "La chaîne en 11 étapes", "Action, documents, responsables"),
        ("7", "Détail des étapes", "Points de vigilance, document associé"),
        ("8", "Récapitulatif & chronologie", "Qui émet quoi, calendrier de l'opération"),
        ("9", "KPI & performance", "Transit, retard, marge, couverture, automatisation"),
        ("10", "Risques", "Matrice probabilité × impact et registre"),
        ("11", "Conformité & checklist", "Exigences UE, documents, statut"),
        ("12", "Annexes", "DUM, facture, titre de transport, colisage, certificat ONSSA"),
        ("13", "Glossaire & avertissement", "Sigles et portée du document"),
    ]
    for n, t, d in sections:
        rows.append([cell(n, True), cell(t, True), cell(d)])
    s.append(data_table(rows, [1.0 * cm, 5.7 * cm, W - 2 * M - 6.7 * cm]))
    s.append(Spacer(1, 10))
    s.append(boxed(
        "<b>Comment lire ce dossier.</b> Les pages 2 à 8 répondent à la question "
        "« pourquoi cette opération a de la valeur ». Les pages 9 à 15 expliquent "
        "« comment elle se documente et se contrôle ». Les pages 16 à 20 donnent "
        "les pièces. La page 21 ferme sur le vocabulaire et les limites.", size="small"))
    return s


def page_resume():
    s = [Paragraph("Résumé exécutif", S["h1"])]
    s.append(Paragraph(
        "Argania Cosmétique SARL, PME de Casablanca, exporte 1 200 flacons "
        "d'huile d'argan cosmétique bio vers le distributeur français "
        "Botanique &amp; Co, à Lyon, pour 28 800 EUR en Incoterms® 2020 FCA "
        "Casablanca. Le dossier décrit l'opération, sa valeur et la chaîne "
        "documentaire qui la rend exécutable.", S["body"]))
    s.append(Paragraph(
        "L'opération est petite en volume et forte en valeur : 7 m³, 500 kg "
        "bruts, mais 24 EUR le flacon et une marge nette de 50,2 %. Cette "
        "densité de valeur explique les trois arbitrages : un transport routier "
        "groupé qui tient le délai, une assurance ad valorem qui couvre ce que "
        "le transporteur ne couvre pas, et un crédit documentaire qui sécurise "
        "le paiement d'un primo-client.", S["body"]))
    s.append(boxed(
        "<b>La thèse du dossier.</b> Sur une marchandise à forte valeur, le coût "
        "du désordre dépasse le coût de la couverture : 100,80 EUR d'assurance "
        "protègent 23 500 EUR d'exposition, 72 EUR de crédit documentaire "
        "sécurisent 20 160 EUR de solde. Chaque euro de logistique est justifié "
        "par un risque qu'il évite."))
    s.append(Spacer(1, 8))
    s.append(Paragraph("Ce que le dossier démontre", S["h2"]))
    points = [
        ("Une valeur réelle", "24,00 EUR par flacon, soit 240 EUR le litre fini "
         "contre 19 EUR le kilo en vrac : la transformation et la marque créent "
         "l'essentiel de la valeur."),
        ("Une chaîne complète", "Onze étapes, du devis à la facture proforma "
         "jusqu'au rapatriement des devises, chacune avec son document et son "
         "responsable."),
        ("Des coûts maîtrisés", "Coût de revient de 9,20 EUR par flacon, "
         "transport à 2 501,70 EUR, marge nette de 14 459,80 EUR."),
        ("Une preuve documentaire", "DUM, EUR.1, certificat bio, facture, "
         "titre de transport et liste de colisage : le dossier se tient de "
         "bout en bout."),
    ]
    rows = [[head("Axe"), head("Démonstration")]]
    for a, b in points:
        rows.append([cell(a, True), cell(b)])
    s.append(data_table(rows, [4.3 * cm, W - 2 * M - 4.3 * cm]))
    return s


def page_fiche():
    s = [Paragraph("1. Fiche de l'opération", S["h1"])]
    s.append(Paragraph(
        "Toutes les données du dossier sont rattachées à un identifiant unique, "
        "EXP-2026-014, qui sert de clé de traçabilité pour les documents, les "
        "calculs et les preuves.", S["body"]))
    rows = [[head("Rubrique"), head("Valeur")]]
    for k, v in OPERATION:
        rows.append([cell(k, True), cell(v)])
    s.append(data_table(rows, [4.4 * cm, W - 2 * M - 4.4 * cm]))
    s.append(Spacer(1, 8))
    s.append(Paragraph("Les parties", S["h2"]))
    rows = [
        [head("Rôle"), head("Acteur"), head("Coordonnées")],
        [cell("Exportateur", True), cell("Argania Cosmétique SARL"),
         cell("Zone industrielle Aïn Sebaâ, Casablanca — ICE 002458719000047")],
        [cell("Acheteur", True), cell("Botanique &amp; Co"),
         cell("14 rue de la République, 69002 Lyon — SIRET 842 197 653 00024")],
        [cell("Transporteur", True), cell("Atlas Freight Lines"),
         cell("Casablanca / Algeciras / Lyon — BL ATF-2026-014")],
        [cell("Banque", True), cell("Attijariwafa Bank"),
         cell("Agence Casablanca Aïn Sebaâ — crédit documentaire")],
    ]
    s.append(data_table(rows, [2.6 * cm, 4.6 * cm, W - 2 * M - 7.2 * cm]))
    return s


def page_produit():
    s = [Paragraph("2. Le produit — catalogue de valeur", S["h1"])]
    s.append(Paragraph(
        "L'huile d'argan cosmétique bio est un produit simple à décrire et cher "
        "à produire : la valeur se joue dans la qualité du lot, la preuve "
        "d'origine et la capacité à documenter chaque étape.", S["lead"]))

    img = None
    if PRODUCT.exists():
        from PIL import Image as PILImage
        with PILImage.open(PRODUCT) as im:
            iw, ih = im.size
        max_w = W - 2 * M
        img = Image(str(PRODUCT), width=max_w, height=max_w * ih / iw)

    rows = [[head("Caractéristique"), head("Valeur")]]
    for k, v in PRODUIT:
        rows.append([cell(k, True), cell(v)])
    t = data_table(rows, [3.9 * cm, W - 2 * M - 3.9 * cm])

    story = [img, Spacer(1, 4),
             Paragraph("Flacon verre ambré 100 ml — photographie réelle du produit "
                       "(dossier produit).", S["fig"]), t]
    s.extend(story)
    s.append(Paragraph("Les trois arguments de valeur", S["h2"]))
    args = [
        ("Prix", "24,00 EUR le flacon, soit 240 EUR le litre fini. Le même "
         "produit en vrac vaut environ 19 EUR le kilo : la marque, le "
         "conditionnement et la traçabilité portent la valeur."),
        ("Marge", "Coût de revient 9,20 EUR, logistique 2,75 EUR : la marge "
         "nette atteint 14 459,80 EUR, soit 50,2 % de l'opération."),
        ("Preuve", "Certificat bio, EUR.1, analyse de lot et code de "
         "traçabilité : la preuve documentaire est l'argument commercial "
         "décisif auprès d'un distributeur spécialisé."),
    ]
    rows = [[head("Argument"), head("Démonstration")]]
    for a, b in args:
        rows.append([cell(a, True), cell(b)])
    s.append(data_table(rows, [2.4 * cm, W - 2 * M - 2.4 * cm]))
    return s


def page_marche():
    s = [Paragraph("3. Marché & valorisation", S["h1"])]
    s.append(Paragraph(
        "Le marché de l'huile d'argan est étroit en volume et élevé en valeur. "
        "La France en est la première destination : 37 % des exportations "
        "marocaines, avec une croissance annuelle d'environ 7,2 %.", S["body"]))

    s.append(Paragraph("Valeur au kilo et au litre", S["h2"]))
    s.append(hbar([
        ("Huile en vrac (€/kg)", 19, MUTED),
        ("Huile finie (€/L)", 240, VIOLET),
    ]))
    s.append(Paragraph("Figure 1 — La transformation multiplie la valeur par "
                       "plus de douze. Sources : Morocco Foodex, IPD, LesEco.", S["fig"]))

    s.append(Paragraph("Volumes exportés par le Maroc", S["h2"]))
    s.append(column_chart([
        ("2025", 526, VIOLET),
        ("Pic historique", 1506, colors.HexColor("#b9a7c9")),
    ], unit="t"))
    s.append(Paragraph("Figure 2 — En tonnes. Le volume reste modeste : la "
                       "stratégie ne peut pas être celle du prix bas.", S["fig"]))

    rows = [[head("Indicateur"), head("Valeur"), head("Lecture")]]
    for a, b, c in [
        ("Exportations marocaines 2025", "526 t", "Un volume étroit"),
        ("Part de la France", "37 %", "Première destination"),
        ("Croissance annuelle", "7,2 %", "Marché dynamique"),
        ("Valeur du litre fini", "240 EUR/L", "Forte valeur ajoutée"),
    ]:
        rows.append([cell(a, True), cell(b), cell(c)])
    s.append(data_table(rows, [6.6 * cm, 3.2 * cm, W - 2 * M - 9.8 * cm],
                        extra=[("ALIGN", (1, 1), (1, -1), "CENTER")]))
    s.append(Spacer(1, 8))
    s.append(boxed(
        "<b>Conséquence pour l'opération.</b> Peu de volume, beaucoup de valeur, "
        "un acheteur exigeant : chaque euro de logistique, d'assurance et de "
        "paiement doit être justifié, et chaque document doit pouvoir être "
        "présenté. C'est le fil conducteur des trois arbitrages qui suivent.",
        size="small"))
    return s


def page_arbitrages():
    s = [Paragraph("4. Les trois arbitrages", S["h1"])]
    s.append(Paragraph(
        "Trois décisions structurent l'opération. Chacune compare un coût "
        "certain à une perte possible.", S["body"]))

    s.append(Paragraph("Transport : le délai contractuel d'abord", S["h2"]))
    s.append(column_chart([
        ("Routier groupé", 2501.70, VIOLET),
        ("Aérien", 4100, colors.HexColor("#c9bfd6")),
        ("Maritime LCL", 2100, colors.HexColor("#9bb7a8")),
    ]))
    s.append(Paragraph("Figure 3 — Coût complet du transport en EUR. Le routier groupé "
                       "tient le délai de 6 à 8 jours pour 2 501,70 EUR "
                       "(fret 2 350,40 + assurance 100,80 + possession 50,50) ; "
                       "l'aérien coûte 1 600 EUR de plus.", S["fig"]))
    s.append(Paragraph(
        "Le maritime LCL est moins cher de 400 EUR mais ajoute une quinzaine de "
        "jours et un transbordement : incompatible avec la promesse de délai "
        "faite à l'acheteur. Le routier groupé est retenu, avec un écart de "
        "117 EUR par rapport à la cotation concurrente.", S["body"]))

    rows = [[head("Option"), head("Coût"), head("Délai"), head("Risque")]]
    for a, b, c, d in [
        ("Routier groupé (retenu)", "2 501,70 EUR", "6–8 j", "maîtrisé"),
        ("Maritime LCL", "2 100 EUR", "+15 j", "transbordement"),
        ("Aérien", "4 100 EUR", "2–3 j", "coût élevé"),
    ]:
        rows.append([cell(a, True), cell(b), cell(c), cell(d)])
    s.append(data_table(rows, [6.0 * cm, 4.0 * cm, 2.8 * cm, W - 2 * M - 12.8 * cm],
                        extra=[("ALIGN", (1, 1), (-1, -1), "CENTER")]))

    s.append(Paragraph("Assurance : couvrir ce que le transporteur ne couvre pas", S["h2"]))
    s.append(Paragraph(
        "La police ad valorem coûte 0,35 % de la valeur, soit 100,80 EUR. Le "
        "transporteur plafonne sa responsabilité à environ 18 % : sans "
        "assurance, 23 500 EUR resteraient à la charge de l'exportateur.",
        S["body"]))

    s.append(Paragraph("Paiement : sécuriser un primo-client", S["h2"]))
    s.append(Paragraph(
        "Le crédit documentaire irrévocable confirmé à vue coûte 0,25 %, soit "
        "72 EUR estimés (78 EUR réalisés, commissions incluses), et garantit le "
        "solde de 20 160 EUR (70 %). Il remplace un "
        "virement à 30 jours qui n'offrirait aucune garantie bancaire.",
        S["body"]))

    s.append(boxed(
        "<b>Lecture.</b> 173 EUR de couverture (assurance + crédit documentaire) "
        "protègent 43 660 EUR d'exposition. Le rapport est sans commune mesure "
        "avec le risque encouru sur une marchandise à forte valeur.", size="small"))
    return s


def page_couts():
    s = [Paragraph("5. Coûts & valeur", S["h1"])]
    s.append(Paragraph(
        "Le coût de revient de 9,20 EUR par flacon se décompose en trois "
        "niveaux : composants, emballage d'expédition, puis conditionnement et "
        "structure.", S["body"]))

    s.append(Paragraph("Structure de coûts de l'opération (EUR)", S["h2"]))
    s.append(hbar([
        ("Structure", 7804.50, VIOLET),
        ("Composants", 2988, colors.HexColor("#8f6ba3")),
        ("Emballage produit", 247.50, colors.HexColor("#6aa88a")),
        ("Fret + BAF", 2350.40, BLUE),
        ("Assurance", 100.80, colors.HexColor("#c98a8a")),
        ("Douane, certif., local, banque", 653, colors.HexColor("#c9a227")),
        ("Emballage logistique", 196, colors.HexColor("#7f9ec9")),
    ], row=23))
    s.append(Paragraph("Figure 4 — Coût complet 14 340,20 EUR = coût de revient "
                       "produit 11 040,00 + logistique et frais 3 300,20. "
                       "La structure et les composants dominent.", S["fig"]))

    rows = [[head("Niveau"), head("Désignation"), head("Total (EUR)"), head("Par flacon")]]
    rows += [
        [cell("1", True), cell("Composants du flacon fini"), cell("2 988,00"), cell("2,49")],
        [cell("2", True), cell("Emballage d'expédition"), cell("247,50"), cell("0,21")],
        [cell("3", True), cell("Conditionnement, contrôle, structure"), cell("7 804,50"), cell("6,50")],
        [cell("", True), cell("Total coût de revient", True), cell("11 040,00", True), cell("9,20", True)],
        [cell("", True), cell("Logistique et frais (L6)", True), cell("3 300,20", True), cell("2,75", True)],
        [cell("", True), cell("Coût complet", True), cell("14 340,20", True), cell("11,95", True)],
    ]
    t = data_table(rows, [1.7 * cm, 7.2 * cm, 3.4 * cm, W - 2 * M - 12.3 * cm],
                   extra=[("BACKGROUND", (0, 4), (-1, 4), VIOLET_SOFT),
                          ("BACKGROUND", (0, 6), (-1, 6), VIOLET_SOFT),
                          ("LINEABOVE", (0, 5), (-1, 5), 0.6, BORDER)])
    s.append(t)

    s.append(Spacer(1, 8))
    s.append(kpi_cards([
        ("24,00 €", "Prix de vente / flacon"),
        ("9,20 €", "Coût de revient / flacon"),
        ("2,75 €", "Logistique / flacon"),
        ("50,2 %", "Marge nette"),
    ]))

    s.append(Paragraph("Marge nette", S["h2"]))
    s.append(Paragraph(
        "Chiffre d'affaires 28 800,00 EUR, coût complet 14 340,20 EUR "
        "(coût de revient 11 040,00 + logistique 3 300,20) : la marge nette "
        "ressort à 14 459,80 EUR, soit 50,2 % de l'opération. Sur une "
        "marchandise à 240 EUR le litre, "
        "cette marge finance la preuve documentaire et la couverture des "
        "risques.", S["body"]))
    return s


def page_chaine():
    s = [Paragraph("6. La chaîne documentaire en 11 étapes", S["h1"])]
    s.append(Paragraph(
        "Chaque étape produit un document et engage un responsable. Les colonnes "
        "suivent l'ordre réel de l'export, du devis au rapatriement des devises.",
        S["body"]))
    rows = [[head("N°"), head("Étape"), head("Documents"), head("Responsables")]]
    for n, action, docs, resp, _, _ in ETAPES:
        rows.append([cell(n, True), cell(action, True), cell(docs), cell(resp)])
    t = Table(rows, colWidths=[0.85 * cm, 6.4 * cm, 4.0 * cm, W - 2 * M - 11.25 * cm],
              repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), VIOLET),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 4.6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4.6),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#faf9fc")]),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, BORDER),
        ("TEXTCOLOR", (0, 1), (0, -1), VIOLET),
        ("ALIGN", (0, 1), (0, -1), "CENTER"),
    ]))
    s.append(t)
    s.append(Spacer(1, 9))
    s.append(boxed(
        "<b>Lecture.</b> Les documents amont (proforma, engagement de change, "
        "certificats) conditionnent la production ; les documents aval (DUM, "
        "EUR.1, titre de transport, facture définitive) conditionnent le "
        "dédouanement, la livraison et le paiement. Le dossier est complet "
        "quand les onze étapes sont documentées et les originaux transmis.",
        size="small"))
    return s


def page_detail(etapes, titre):
    s = [Paragraph(titre, S["h1"])]
    for n, action, docs, resp, vigilance, annexe in etapes:
        block = [
            Paragraph(f"<font color='#742774'>{n}.</font> {action}", S["h2"]),
            Paragraph(f"<b>Documents :</b> {docs} &nbsp;·&nbsp; "
                      f"<b>Responsables :</b> {resp}", S["small"]),
            Paragraph(f"<b>Point de vigilance :</b> {vigilance}", S["body"]),
        ]
        if annexe != "—":
            block.append(Paragraph(f"<font color='#b8860b'><b>Document repris :</b> "
                                   f"{annexe}</font>", S["small"]))
        s.append(KeepTogether(block))
    return s


def page_recap_chrono():
    s = [Paragraph("8. Récapitulatif documentaire & chronologie", S["h1"])]
    s.append(Paragraph("Qui émet chaque document, et à quel moment de l'opération.",
                       S["body"]))
    rows = [[head("Document"), head("Émis par"), head("Étape"), head("Remis à")]]
    for d, e, st, r in RECAP:
        rows.append([cell(d, True), cell(e), cell(st), cell(r)])
    t = data_table(rows, [5.8 * cm, 4.4 * cm, 1.6 * cm, W - 2 * M - 11.8 * cm],
                   extra=[("ALIGN", (2, 1), (2, -1), "CENTER")])
    s.append(t)

    s.append(Spacer(1, 10))
    s.append(Paragraph("Chronologie de l'opération", S["h2"]))
    s.append(timeline([
        ("02/11", "Enlèvement"),
        ("03/11", "Tanger Med"),
        ("04/11", "Algeciras"),
        ("06/11", "Burgos"),
        ("08/11", "Lyon"),
        ("10/11", "Livraison"),
    ]))
    s.append(Paragraph("Figure 5 — Du 2 au 10 novembre 2026 : retard de 17,8 h "
                       "sur l'ETA du 09/11 18:00, transit de 8,1 jours.", S["fig"]))
    s.append(Paragraph(
        "Le calendrier suit le trajet Casablanca → Tanger Med → Algeciras → "
        "Lyon. Le dédouanement intervient après l'arrivée, la livraison clôt "
        "l'opération. Chaque événement est horodaté et comparé à l'heure "
        "prévue : le retard est mesuré, jamais raconté.", S["body"]))
    return s


def page_kpi():
    s = [Paragraph("9. KPI & performance", S["h1"])]
    s.append(Paragraph(
        "Quatre indicateurs résument la performance de l'opération. Ils sont "
        "calculés à partir des mêmes données que les livrables, sans saisie "
        "manuelle.", S["body"]))

    s.append(gauges([
        ("Marge nette", 50.2, VIOLET),
        ("Couverture des risques", 81.3, GREEN),
        ("Gain de temps documentaire", 86.9, BLUE),
        ("Champs douaniers exploitables", 75.0, colors.HexColor("#c9a227")),
    ]))
    s.append(Paragraph("Figure 6 — Indicateurs de performance du run nominal.",
                       S["fig"]))

    s.append(Paragraph("Transit et automatisation", S["h2"]))
    s.append(hbar([
        ("Traitement manuel (h)", 16.0, colors.HexColor("#c9bfd6")),
        ("Traitement automatisé (h)", 2.1, VIOLET),
    ]))
    s.append(Paragraph("Figure 7 — Temps de production documentaire : le gain "
                       "atteint 86,9 %.", S["fig"]))

    rows = [[head("Indicateur"), head("Nominal"), head("Perturbé")]]
    kpis = [
        ("Coût complet transport", "2 501,70 EUR", "2 618,67 EUR"),
        ("Transit", "8,1 jours", "8,1 jours"),
        ("Retard", "17,8 h", "17,8 h"),
        ("Marge nette", "50,2 %", "49,8 %"),
        ("Champs douaniers", "12 / 16", "10 / 16"),
        ("Anomalies", "4", "12"),
    ]
    for a, b, c in kpis:
        rows.append([cell(a, True), cell(b), cell(c)])
    t = data_table(rows, [6.2 * cm, 5.4 * cm, W - 2 * M - 11.6 * cm],
                   extra=[("ALIGN", (1, 1), (-1, -1), "CENTER")])
    s.append(t)
    s.append(Spacer(1, 8))
    s.append(Paragraph("Définition des indicateurs", S["h2"]))
    rows = [[head("Indicateur"), head("Calcul"), head("Valeur")]]
    for a, b, c in [
        ("Marge nette", "(CA − coûts) / CA", "50,2 %"),
        ("Couverture des risques", "exposition couverte / exposition totale", "81,3 %"),
        ("Gain de temps", "1 − automatisé / manuel", "86,9 %"),
        ("Champs exploitables", "champs valides / champs requis", "12 / 16"),
    ]:
        rows.append([cell(a, True), cell(b), cell(c)])
    s.append(data_table(rows, [4.6 * cm, 8.2 * cm, W - 2 * M - 12.8 * cm],
                        extra=[("ALIGN", (2, 1), (2, -1), "CENTER")]))
    s.append(Spacer(1, 6))
    s.append(boxed(
        "<b>Ce que montre l'écart.</b> Le scénario perturbé dégrade le coût, la "
        "marge et le nombre d'anomalies. La chaîne ne masque pas "
        "l'écart : elle l'affiche, le qualifie et le journalise.", size="small"))
    return s


def page_risques():
    s = [Paragraph("10. Risques", S["h1"])]
    s.append(Paragraph(
        "Dix risques sont identifiés, notés de 1 à 5 en probabilité et en "
        "impact. Le score est le produit des deux : il pilote la priorité des "
        "mesures.", S["body"]))

    s.append(Paragraph("Matrice probabilité × impact", S["h2"]))
    grid = {}
    for code, label, p, i in RISQUES:
        grid.setdefault((p, i), []).append(code)

    def color_for(score):
        if score <= 4:
            return colors.HexColor("#d1fae5")
        if score <= 9:
            return colors.HexColor("#fef3c7")
        if score <= 14:
            return colors.HexColor("#fed7aa")
        return colors.HexColor("#fecaca")

    header = [head("P/I")] + [head(str(i)) for i in range(1, 6)]
    rows = [header]
    for p in range(5, 0, -1):
        row = [cell(f"P{p}", True)]
        for i in range(1, 6):
            codes = grid.get((p, i), [])
            row.append(Paragraph(" ".join(codes), S["cell"]))
        rows.append(row)
    t = Table(rows, colWidths=[1.9 * cm] + [(W - 2 * M - 1.9 * cm) / 5] * 5)
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), VIOLET),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
        ("BACKGROUND", (0, 1), (0, -1), VIOLET_SOFT),
        ("GRID", (0, 0), (-1, -1), 0.6, colors.white),
        ("BOX", (0, 0), (-1, -1), 0.8, BORDER),
    ]
    for r, p in enumerate(range(5, 0, -1), start=1):
        for i in range(1, 6):
            style.append(("BACKGROUND", (i, r), (i, r), color_for(p * i)))
    t.setStyle(TableStyle(style))
    s.append(t)
    s.append(Paragraph("Figure 8 — Vert : faible (≤ 4) · jaune : moyen (5–9) · "
                       "orange : élevé (10–14) · rouge : critique (≥ 15).", S["fig"]))

    s.append(Paragraph("Registre des risques", S["h2"]))
    rows = [[head("Code"), head("Risque"), head("P"), head("I"), head("Score")]]
    for code, label, p, i in RISQUES:
        rows.append([cell(code, True), cell(label), cell(str(p)), cell(str(i)),
                     cell(str(p * i))])
    t = data_table(rows, [1.3 * cm, 9.4 * cm, 1.1 * cm, 1.1 * cm,
                          W - 2 * M - 12.9 * cm],
                   extra=[("ALIGN", (2, 1), (-1, -1), "CENTER")])
    s.append(t)

    s.append(Paragraph("Mesures de couverture", S["h2"]))
    rows = [[head("Risque"), head("Mesure"), head("Effet")]]
    for a, b, c in [
        ("R3 Non-paiement", "Crédit documentaire confirmé", "Solde de 20 160 EUR sécurisé"),
        ("R2 Perte totale cargaison", "Assurance ad valorem 0,35 %", "23 500 EUR couverts"),
        ("R1 / R9 Retard, blocage", "Routier groupé + marge de délai", "Délai tenu, écart de 117 EUR"),
        ("R10 Documentation", "Contrôle à quatre yeux + journal", "12 champs sur 16 validés"),
    ]:
        rows.append([cell(a, True), cell(b), cell(c)])
    s.append(data_table(rows, [4.8 * cm, 6.2 * cm, W - 2 * M - 11.0 * cm]))
    return s


def page_conformite():
    s = [Paragraph("11. Conformité & checklist", S["h1"])]
    s.append(Paragraph(
        "Une exportation cosmétique vers l'Union européenne exige des pièces "
        "précises. Cette checklist indique le document attendu, qui le produit "
        "et son statut dans la préparation.", S["body"]))
    rows = [[head("Exigence"), head("Document"), head("Produit par"), head("Statut")]]
    for a, b, c, d in CONFORMITE:
        rows.append([cell(a, True), cell(b), cell(c), cell(d)])
    t = data_table(rows, [5.0 * cm, 4.3 * cm, 4.6 * cm, W - 2 * M - 13.9 * cm],
                   extra=[("ALIGN", (3, 1), (3, -1), "CENTER")])
    s.append(t)
    s.append(Spacer(1, 10))
    s.append(Paragraph("Les points bloquants", S["h2"]))
    s.append(Paragraph(
        "Trois points conditionnent la mise sur le marché européen : la "
        "notification CPNP, le dossier d'information produit et l'évaluation de "
        "sécurité. Sans eux, la marchandise peut être exportée mais pas "
        "légalement commercialisée dans l'UE. Le certificat bio doit, lui, "
        "correspondre au référentiel accepté par l'acheteur.", S["body"]))
    s.append(Paragraph(
        "À l'export, la DUM et l'EUR.1 sont les deux pièces douanières "
        "déterminantes : la première matérialise la déclaration, la seconde "
        "ouvre la préférence tarifaire UE-Maroc. L'emballage bois doit porter "
        "le marquage NIMP-15, faute de quoi le lot peut être refusé.", S["body"]))
    s.append(boxed(
        "<b>Statut global.</b> L'opération est <b>documentée</b> mais pas "
        "<b>conforme</b> : les pièces sont préparées et cohérentes, aucune "
        "n'est déposée auprès d'un système officiel. Le dossier décrit une "
        "préparation, pas une autorisation.", size="small"))
    return s


def page_glossaire():
    s = [Paragraph("13. Glossaire & avertissement", S["h1"])]
    s.append(Paragraph("Les sigles utilisés dans le dossier.", S["body"]))
    rows = [[head("Sigle"), head("Définition")]]
    for a, b in GLOSSAIRE:
        rows.append([cell(a, True), cell(b)])
    s.append(data_table(rows, [2.4 * cm, W - 2 * M - 2.4 * cm]))

    s.append(Spacer(1, 14))
    s.append(Paragraph("Avertissement", S["h2"]))
    s.append(Paragraph(
        "Ce dossier est un document de <b>préparation</b>. Les données de "
        "l'opération (prix, poids, valeurs, cotations, délais) sont "
        "<b>estimatives et fictives</b>. Aucun système officiel (PortNet, ADII, "
        "CPNP, ONSSA) n'est connecté, aucune déclaration n'est déposée, aucun "
        "paiement ni contrat d'assurance n'est exécuté.", S["body"]))
    s.append(Paragraph(
        "Les documents en annexe sont des <b>modèles remplis à titre "
        "d'illustration</b> : ils ne constituent ni une déclaration en douane "
        "valide ni un titre de transport négociable. Ils doivent être établis "
        "par les parties habilitées — déclarant en douane, transporteur, "
        "assureur, personne responsable UE.", S["body"]))
    s.append(Paragraph(
        "Les données de marché sont publiques et sourcées (Morocco Foodex, "
        "Import Promotion Desk, LesEco, Mordor) ; elles donnent des ordres de "
        "grandeur, pas une vérité comptable.", S["body"]))
    s.append(Spacer(1, 20))
    s.append(Paragraph(
        "<font color='#742774'><b>AYMANE ROUCHDI</b></font> — Apogée 24010384 · "
        "ENCG SETTAT · Projet professionnel de fin de module · 2026", S["small"]))
    return s


def annexes_pages():
    """Retourne le flux des 5 pages d'annexes (headings inclus)."""
    story = [Paragraph("12. Annexes — documents types", S["h1"])]
    story.append(Paragraph(
        "Les cinq documents ci-dessous sont des modèles <b>remplis avec les "
        "données de l'opération EXP-2026-014</b> (Argania Cosmétique, Botanique "
        "&amp; Co, 1 200 flacons, 28 800 EUR), de sorte que le dossier soit "
        "cohérent de bout en bout. Ils restent des modèles d'illustration et non "
        "des pièces officielles.", S["body"]))

    items = [
        ("01-DUM-declaration-douane.png",
         "Annexe 1 — Déclaration Unique de Marchandises (DUM)",
         "Modèle rempli : exportateur Argania, destinataire Botanique &amp; Co, "
         "valeur 28 800 EUR (étape 8)."),
        ("02-facture.png",
         "Annexe 2 — Facture commerciale",
         "Facture EXP-2026-014 : 1 200 flacons à 24,00 EUR, total 28 800 EUR, "
         "TVA exportation exonérée (étapes 1 et 7)."),
        ("03-cmr-lettre-de-voiture.png",
         "Annexe 3 — Lettre de voiture internationale (CMR)",
         "CMR-2026-014 : Casablanca → Lyon, Atlas Freight, "
         "100 cartons / 5 palettes, 500 kg, 7 m³ (étape 9)."),
        ("04-liste-de-colisage.png",
         "Annexe 4 — Liste de colisage",
         "Colisage EXP-2026-014 : 1 200 flacons, 100 cartons, 5 palettes, "
         "360 kg net / 500 kg brut, 7 m³ (étape 6)."),
        ("05-certificat-onssa.png",
         "Annexe 5 — Certificat sanitaire ONSSA",
         "Certificat ONSSA/CS/2026/014-AR : lot LOT-AR-2026-014, "
         "1 200 flacons, analyses conformes, destination France (étapes 3 et 4)."),
    ]

    avail_w = W - 2 * M
    for idx, (fname, title, caption) in enumerate(items):
        path = ANNEX_DIR / fname
        if idx > 0:
            story.append(PageBreak())
        story.append(Paragraph(title, S["cap"]))
        story.append(Paragraph(caption, S["small"]))
        story.append(Spacer(1, 5))
        if path.exists():
            from PIL import Image as PILImage
            with PILImage.open(path) as im:
                iw, ih = im.size
            max_w = avail_w
            max_h = H - 2 * M - 6.6 * cm
            scale = min(max_w / iw, max_h / ih)
            img = Image(str(path), width=iw * scale, height=ih * scale)
            bx = Table([[img]], colWidths=[avail_w])
            bx.setStyle(TableStyle([
                ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#faf9fc")),
            ]))
            story.append(bx)
        else:
            story.append(Paragraph(f"<i>Image manquante : {fname}</i>", S["body"]))
    return story


def build_story():
    story = []
    story += page_sommaire()
    story.append(PageBreak())
    story += page_resume()
    story.append(PageBreak())
    story += page_fiche()
    story.append(PageBreak())
    story += page_produit()
    story.append(PageBreak())
    story += page_marche()
    story.append(PageBreak())
    story += page_arbitrages()
    story.append(PageBreak())
    story += page_couts()
    story.append(PageBreak())
    story += page_chaine()
    story.append(PageBreak())
    story += page_detail(ETAPES[:6], "7. Détail des étapes 1 à 6")
    story.append(PageBreak())
    story += page_detail(ETAPES[6:], "7. Détail des étapes 7 à 11")
    story.append(PageBreak())
    story += page_recap_chrono()
    story.append(PageBreak())
    story += page_kpi()
    story.append(PageBreak())
    story += page_risques()
    story.append(PageBreak())
    story += page_conformite()
    story.append(PageBreak())
    story += annexes_pages()
    story.append(PageBreak())
    story += page_glossaire()
    return story


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    doc = BaseDocTemplate(
        str(PDF), pagesize=A4,
        leftMargin=M, rightMargin=M, topMargin=1.9 * cm, bottomMargin=1.9 * cm,
        title="Dossier d'export — EXP-2026-014",
        author="AYMANE ROUCHDI",
        subject="Catalogue de valeur et chaîne documentaire de l'export",
    )
    frame = Frame(M, 1.9 * cm, W - 2 * M, H - 1.9 * cm - 1.9 * cm, id="body")
    doc.addPageTemplates([
        PageTemplate(id="cover", frames=[frame], onPage=draw_cover),
        PageTemplate(id="page", frames=[frame], onPage=draw_page),
    ])

    story = [NextPageTemplate("page"), Spacer(1, 1), PageBreak()] + build_story()
    doc.build(story)
    print(f"Écrit : {PDF} ({PDF.stat().st_size // 1024} Ko)")


if __name__ == "__main__":
    main()
