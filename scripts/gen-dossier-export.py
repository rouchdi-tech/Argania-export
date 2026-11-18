"""Génère le dossier d'export EXP-2026-014 en PDF (deliverable unique).

Usage : python scripts/gen-dossier-export.py
Sortie : docs/dossier-export/DOSSIER-EXPORT-Argania.pdf

Dépendance : reportlab (pip install reportlab)
"""

from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm, mm
from reportlab.platypus import (
    BaseDocTemplate, Frame, Image, KeepTogether, NextPageTemplate, PageBreak,
    PageTemplate, Paragraph, Spacer, Table, TableStyle,
)

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "docs" / "dossier-export"
ANNEX_DIR = OUT_DIR / "annexes"
PDF = OUT_DIR / "DOSSIER-EXPORT-Argania.pdf"

VIOLET = colors.HexColor("#742774")
VIOLET_DARK = colors.HexColor("#4a1950")
VIOLET_SOFT = colors.HexColor("#ede7f3")
INK = colors.HexColor("#1e1b2e")
MUTED = colors.HexColor("#6b6b7b")
BORDER = colors.HexColor("#e8e6ef")
GOLD = colors.HexColor("#b8860b")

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
    ("Transport", "Maritime : Casablanca → Tanger Med → Algeciras → Lyon"),
    ("Départ / ETA", "02/11/2026 · arrivée prévue 09/11/2026"),
    ("Paiement", "30 % à la commande · 70 % crédit documentaire irrévocable confirmé à vue"),
]

ETAPES = [
    ("1", "Confirmer la commande et la facture proforma",
     "Facture proforma", "Exportateur, acheteur",
     "Verrouiller quantité, prix, Incoterm et délai avant de produire.",
     "Annexe 2 — Facture"),
    ("2", "Domicilier l'opération et obtenir le titre d'exportation",
     "Engagement de change", "Exportateur, banque",
     "La domiciliation conditionne le rapatriement des devises.",
     "—"),
    ("3", "Produire, contrôler et faire analyser le lot",
     "Certificat d'analyse, FDS", "Exportateur, laboratoire",
     "Traçabilité du lot : analyses physico-chimiques et FDS à jour.",
     "—"),
    ("4", "Obtenir le certificat bio du lot",
     "Certificat bio", "Organisme certificateur",
     "Le référentiel bio doit être accepté par l'acheteur UE.",
     "—"),
    ("5", "Réunir les pièces de conformité cosmétique UE",
     "CPNP, DIP, CPSR", "Personne responsable UE",
     "Notification CPNP et évaluation de sécurité avant mise sur le marché.",
     "—"),
    ("6", "Emballer, palettiser et peser",
     "Liste de colisage, NIMP-15", "Exportateur",
     "Marquage NIMP-15 obligatoire pour les palettes bois.",
     "Annexe 4 — Liste de colisage"),
    ("7", "Émettre la facture et souscrire l'assurance",
     "Facture, assurance", "Exportateur, assureur",
     "Couverture ad valorem : le transporteur plafonne sa responsabilité.",
     "Annexe 2 — Facture"),
    ("8", "Déposer la DUM et demander l'EUR.1",
     "DUM, EUR.1", "Déclarant, douane",
     "EUR.1 ouvre la préférence tarifaire UE-Maroc ; DUM = déclaration export.",
     "Annexe 1 — DUM"),
    ("9", "Remettre la marchandise au transporteur",
     "Titre de transport", "Transporteur",
     "Le titre de transport matérialise la remise et le transfert FCA.",
     "Annexe 3 — Bill of Lading"),
    ("10", "Envoyer les originaux à l'acheteur",
     "Dossier complet", "Exportateur",
     "Originaux (BL, EUR.1, facture, certificats) exigés par la banque.",
     "—"),
    ("11", "Suivre le paiement et le rapatriement des devises",
     "Engagement de change", "Exportateur, banque",
     "Clôturer l'engagement de change dans les délais réglementaires.",
     "—"),
]

ANNEXES = [
    ("01-DUM-declaration-douane.png",
     "Annexe 1 — Déclaration Unique de Marchandises (DUM)",
     "Modèle rempli avec les données EXP-2026-014 : exportateur Argania, "
     "destinataire Botanique &amp; Co, valeur 28 800 EUR (étape 8)."),
    ("02-facture.png",
     "Annexe 2 — Facture commerciale",
     "Facture EXP-2026-014 : 1 200 flacons à 24,00 EUR, total 28 800 EUR, "
     "TVA exportation exonérée (étapes 1 et 7)."),
    ("03-bill-of-lading.png",
     "Annexe 3 — Titre de transport (Bill of Lading)",
     "Connaissement ATF-2026-014 : Casablanca → Algeciras → Lyon, "
     "100 cartons / 5 palettes, 500 kg (étape 9)."),
    ("04-liste-de-colisage.png",
     "Annexe 4 — Liste de colisage",
     "Colisage EXP-2026-014 : 1 200 flacons, 100 cartons, 5 palettes, "
     "360 kg net / 500 kg brut, 7 m³ (étape 6)."),
]

# ---------------------------------------------------------------- styles
ss = getSampleStyleSheet()

S = {
    "h1": ParagraphStyle("h1", parent=ss["Heading1"], fontName="Helvetica-Bold",
                         fontSize=17, leading=21, textColor=VIOLET_DARK,
                         spaceBefore=2, spaceAfter=8),
    "h2": ParagraphStyle("h2", parent=ss["Heading2"], fontName="Helvetica-Bold",
                         fontSize=12.5, leading=15, textColor=VIOLET,
                         spaceBefore=14, spaceAfter=6),
    "body": ParagraphStyle("body", parent=ss["BodyText"], fontName="Helvetica",
                           fontSize=9.6, leading=13.5, textColor=INK,
                           spaceAfter=6, alignment=TA_LEFT),
    "small": ParagraphStyle("small", parent=ss["BodyText"], fontName="Helvetica",
                            fontSize=8.2, leading=11, textColor=MUTED),
    "cell": ParagraphStyle("cell", parent=ss["BodyText"], fontName="Helvetica",
                           fontSize=8.4, leading=10.5, textColor=INK),
    "cellb": ParagraphStyle("cellb", parent=ss["BodyText"], fontName="Helvetica-Bold",
                            fontSize=8.4, leading=10.5, textColor=INK),
    "head": ParagraphStyle("head", parent=ss["BodyText"], fontName="Helvetica-Bold",
                           fontSize=8.2, leading=10, textColor=colors.white),
    "kicker": ParagraphStyle("kicker", parent=ss["BodyText"], fontName="Helvetica-Bold",
                             fontSize=8.5, leading=11, textColor=GOLD),
    "cap": ParagraphStyle("cap", parent=ss["BodyText"], fontName="Helvetica-Bold",
                          fontSize=10.5, leading=13, textColor=VIOLET_DARK,
                          spaceBefore=6, spaceAfter=3),
}


def cell(text, bold=False):
    return Paragraph(text, S["cellb"] if bold else S["cell"])


def head(text):
    return Paragraph(text, S["head"])


# ---------------------------------------------------------------- canvas
def draw_cover(canvas, doc):
    canvas.saveState()
    # fond supérieur violet
    canvas.setFillColor(VIOLET)
    canvas.rect(0, H - 9.6 * cm, W, 9.6 * cm, stroke=0, fill=1)
    canvas.setFillColor(VIOLET_DARK)
    canvas.rect(0, H - 9.9 * cm, W, 0.3 * cm, stroke=0, fill=1)

    canvas.setFillColor(colors.HexColor("#d9b8e6"))
    canvas.setFont("Helvetica-Bold", 10)
    canvas.drawString(M, H - 2.2 * cm, "ARGANIA COSMÉTIQUE SARL  ·  CASABLANCA → LYON")

    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica-Bold", 40)
    canvas.drawString(M, H - 5.0 * cm, "DOSSIER")
    canvas.drawString(M, H - 6.6 * cm, "D'EXPORT")

    canvas.setFillColor(colors.HexColor("#f0e6f6"))
    canvas.setFont("Helvetica", 15)
    canvas.drawString(M, H - 8.1 * cm, "Opération EXP-2026-014")
    canvas.setFont("Helvetica", 10.5)
    canvas.drawString(M, H - 8.8 * cm,
                      "Huile d'argan cosmétique bio · 1 200 flacons · 28 800 EUR · FCA Casablanca")

    # bloc infos
    y = H - 12.0 * cm
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 11)
    canvas.drawString(M, y, "Chaîne documentaire de l'exportation")
    canvas.setFont("Helvetica", 9.5)
    canvas.setFillColor(MUTED)
    lines = [
        "Onze étapes, du devis à la facture proforma jusqu'au rapatriement des devises.",
        "Pour chaque étape : l'action, les documents produits et les responsables.",
        "Les quatre documents clés sont reproduits en annexe.",
    ]
    for i, ln in enumerate(lines):
        canvas.drawString(M, y - 0.65 * cm - i * 0.55 * cm, ln)

    # filet
    canvas.setStrokeColor(BORDER)
    canvas.setLineWidth(1)
    canvas.line(M, 4.6 * cm, W - M, 4.6 * cm)

    # auteur
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 11)
    canvas.drawString(M, 3.7 * cm, "AYMANE ROUCHDI")
    canvas.setFont("Helvetica", 9.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(M, 3.15 * cm, "Apogée 24010384 — ENCG SETTAT")
    canvas.drawString(M, 2.65 * cm, "Projet professionnel de fin de module · 2026")

    # pastille
    canvas.setFillColor(VIOLET_SOFT)
    canvas.roundRect(W - M - 3.3 * cm, 2.55 * cm, 3.3 * cm, 1.7 * cm, 0.25 * cm, stroke=0, fill=1)
    canvas.setFillColor(VIOLET)
    canvas.setFont("Helvetica-Bold", 7.5)
    canvas.drawCentredString(W - M - 1.65 * cm, 3.72 * cm, "RÉFÉRENCE")
    canvas.setFont("Helvetica-Bold", 11)
    canvas.drawCentredString(W - M - 1.65 * cm, 3.15 * cm, "EXP-2026-014")
    canvas.setFont("Helvetica", 7)
    canvas.setFillColor(MUTED)
    canvas.drawCentredString(W - M - 1.65 * cm, 2.78 * cm, "Novembre 2026")

    canvas.setFillColor(colors.HexColor("#c9c7d2"))
    canvas.setFont("Helvetica", 7.2)
    canvas.drawString(M, 1.6 * cm,
                      "Données estimatives et fictives · aucun système officiel connecté · document de préparation")
    canvas.restoreState()


def draw_page(canvas, doc):
    canvas.saveState()
    # bandeau
    canvas.setFillColor(VIOLET)
    canvas.rect(0, H - 1.05 * cm, W, 1.05 * cm, stroke=0, fill=1)
    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica-Bold", 8)
    canvas.drawString(M, H - 0.72 * cm, "DOSSIER D'EXPORT")
    canvas.setFont("Helvetica", 8)
    canvas.drawRightString(W - M, H - 0.72 * cm, "EXP-2026-014 · Argania Cosmétique")

    # pied
    canvas.setStrokeColor(BORDER)
    canvas.setLineWidth(0.7)
    canvas.line(M, 1.45 * cm, W - M, 1.45 * cm)
    canvas.setFillColor(MUTED)
    canvas.setFont("Helvetica", 7.5)
    canvas.drawString(M, 1.05 * cm, "AYMANE ROUCHDI · Apogée 24010384 · ENCG SETTAT")
    canvas.setFont("Helvetica-Bold", 7.5)
    canvas.drawRightString(W - M, 1.05 * cm, f"Page {canvas.getPageNumber()}")
    canvas.restoreState()


# ---------------------------------------------------------------- contenu
def build_story():
    story = []

    # ---------- sommaire ----------
    story.append(Paragraph("Sommaire", S["h1"]))
    story.append(Paragraph(
        "Ce dossier regroupe la fiche de l'opération, la chaîne documentaire de "
        "l'export en onze étapes et les documents types correspondants.", S["body"]))
    sommaire = [
        ("1", "Fiche de l'opération", "Exportateur, acheteur, produit, valeurs, Incoterm"),
        ("2", "La chaîne documentaire en 11 étapes", "Action · documents · responsables"),
        ("3", "Détail des étapes et points de vigilance", "Ce qui bloque, ce qui se vérifie"),
        ("4", "Annexes — documents types", "DUM, facture, titre de transport, liste de colisage"),
        ("5", "Avertissement", "Portée et limites du dossier"),
    ]
    rows = [[head(""), head("Section"), head("Contenu")]]
    for n, t, d in sommaire:
        rows.append([cell(n, True), cell(t, True), cell(d)])
    t = Table(rows, colWidths=[1.1 * cm, 6.4 * cm, W - 2 * M - 7.5 * cm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), VIOLET),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#faf9fc")]),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, BORDER),
    ]))
    story.append(t)

    # ---------- 1. fiche opération ----------
    story.append(Paragraph("1. Fiche de l'opération", S["h1"]))
    story.append(Paragraph(
        "Argania Cosmétique SARL conditionne de l'huile d'argan cosmétique bio "
        "issue d'une coopérative d'Essaouira et l'exporte vers le distributeur "
        "français Botanique &amp; Co. L'opération EXP-2026-014 sert de cas fil "
        "rouge à toute la chaîne documentaire.", S["body"]))

    rows = [[head("Rubrique"), head("Valeur")]]
    for k, v in OPERATION:
        rows.append([cell(k, True), cell(v)])
    t = Table(rows, colWidths=[4.4 * cm, W - 2 * M - 4.4 * cm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), VIOLET),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 4.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#faf9fc")]),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, BORDER),
        ("TEXTCOLOR", (0, 1), (0, -1), VIOLET_DARK),
    ]))
    story.append(t)

    # ---------- 2. chaîne en 11 étapes ----------
    story.append(PageBreak())
    story.append(Paragraph("2. La chaîne documentaire en 11 étapes", S["h1"]))
    story.append(Paragraph(
        "Chaque étape produit un document et engage un responsable précis. La "
        "colonne « Annexe » renvoie aux documents types reproduits en partie 4.", S["body"]))

    rows = [[head("N°"), head("Étape"), head("Documents"), head("Responsables")]]
    for n, action, docs, resp, _, _ in ETAPES:
        rows.append([cell(n, True), cell(action, True), cell(docs), cell(resp)])
    t = Table(rows, colWidths=[0.9 * cm, 6.5 * cm, 4.0 * cm, W - 2 * M - 11.4 * cm],
              repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), VIOLET),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#faf9fc")]),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, BORDER),
        ("TEXTCOLOR", (0, 1), (0, -1), VIOLET),
        ("ALIGN", (0, 1), (0, -1), "CENTER"),
    ]))
    story.append(t)
    story.append(Spacer(1, 10))
    note = Table([[Paragraph(
        "<b>Lecture :</b> les documents « amont » (facture proforma, engagement de change, "
        "certificats) conditionnent la production ; les documents « aval » (DUM, EUR.1, "
        "titre de transport, facture définitive) conditionnent le dédouanement, la livraison "
        "et le paiement. Un dossier d'export est complet quand les onze étapes sont "
        "documentées et que les originaux sont transmis à l'acheteur.", S["small"])]],
        colWidths=[W - 2 * M])
    note.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), VIOLET_SOFT),
        ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor("#d9c7e4")),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(note)

    # ---------- 3. détail + vigilance ----------
    story.append(PageBreak())
    story.append(Paragraph("3. Détail des étapes et points de vigilance", S["h1"]))
    story.append(Paragraph(
        "Ce que chaque étape doit garantir, et le point qui fait généralement "
        "échouer un dossier d'export.", S["body"]))

    for n, action, docs, resp, vigilance, annexe in ETAPES:
        block = []
        block.append(Paragraph(f"<font color='#742774'>{n}.</font> {action}", S["h2"]))
        block.append(Paragraph(
            f"<b>Documents :</b> {docs} &nbsp;·&nbsp; <b>Responsables :</b> {resp}", S["small"]))
        block.append(Paragraph(f"<b>Point de vigilance :</b> {vigilance}", S["body"]))
        if annexe != "—":
            block.append(Paragraph(f"<font color='#b8860b'><b>Document repris :</b> {annexe}</font>", S["small"]))
        block.append(Spacer(1, 4))
        story.append(KeepTogether(block))

    # ---------- 3 bis. récapitulatif documentaire ----------
    story.append(Paragraph("Récapitulatif documentaire", S["h1"]))
    story.append(Paragraph(
        "Qui émet chaque document, à quelle étape, et à qui il est remis.", S["body"]))
    recap = [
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
    rows = [[head("Document"), head("Émis par"), head("Étape"), head("Remis à")]]
    for d, e, s, r in recap:
        rows.append([cell(d, True), cell(e), cell(s), cell(r)])
    t = Table(rows, colWidths=[5.9 * cm, 4.4 * cm, 1.7 * cm, W - 2 * M - 12.0 * cm],
              repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), VIOLET),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#faf9fc")]),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, BORDER),
        ("ALIGN", (2, 1), (2, -1), "CENTER"),
    ]))
    story.append(t)

    # ---------- 4. annexes ----------
    story.append(PageBreak())
    story.append(Paragraph("4. Annexes — documents types", S["h1"]))
    story.append(Paragraph(
        "Les quatre documents ci-dessous sont des modèles <b>remplis avec les "
        "données de l'opération EXP-2026-014</b> (Argania Cosmétique, Botanique "
        "&amp; Co, 1 200 flacons, 28 800 EUR), de sorte que le dossier soit "
        "cohérent de bout en bout. Ils restent des modèles d'illustration et non "
        "des pièces officielles.", S["body"]))

    avail_w = W - 2 * M
    for idx, (fname, title, caption) in enumerate(ANNEXES):
        path = ANNEX_DIR / fname
        if idx > 0:
            story.append(PageBreak())
        story.append(Paragraph(title, S["cap"]))
        story.append(Paragraph(caption, S["small"]))
        story.append(Spacer(1, 6))
        if path.exists():
            from PIL import Image as PILImage
            with PILImage.open(path) as im:
                iw, ih = im.size
            max_w = avail_w
            max_h = H - 2 * M - 6.2 * cm
            scale = min(max_w / iw, max_h / ih)
            img = Image(str(path), width=iw * scale, height=ih * scale)
            box = Table([[img]], colWidths=[avail_w])
            box.setStyle(TableStyle([
                ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#faf9fc")),
            ]))
            story.append(box)
        else:
            story.append(Paragraph(f"<i>Image manquante : {fname}</i>", S["body"]))

    # ---------- 5. avertissement ----------
    story.append(PageBreak())
    story.append(Paragraph("5. Avertissement", S["h1"]))
    story.append(Paragraph(
        "Ce dossier est un document de <b>préparation</b>. Les données de "
        "l'opération (prix, poids, valeurs, cotations, délais) sont "
        "<b>estimatives et fictives</b>. Aucun système officiel (PortNet, ADII, "
        "CPNP, ONSSA) n'est connecté, aucune déclaration n'est déposée, aucun "
        "paiement ni contrat d'assurance n'est exécuté.", S["body"]))
    story.append(Paragraph(
        "Les documents en annexe sont des <b>modèles remplis à titre "
        "d'illustration</b> et ne constituent ni une déclaration en douane valide "
        "ni un titre de transport négociable. Ils doivent être établis par les "
        "parties habilitées (déclarant en douane, transporteur, assureur, personne "
        "responsable UE).", S["body"]))
    story.append(Spacer(1, 10))
    story.append(Paragraph(
        "<font color='#742774'><b>AYMANE ROUCHDI</b></font> — Apogée 24010384 · "
        "ENCG SETTAT · Projet professionnel de fin de module · 2026", S["small"]))

    return story


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    doc = BaseDocTemplate(
        str(PDF), pagesize=A4,
        leftMargin=M, rightMargin=M, topMargin=1.9 * cm, bottomMargin=1.9 * cm,
        title="Dossier d'export — EXP-2026-014",
        author="AYMANE ROUCHDI",
        subject="Chaîne documentaire de l'export — Argania Cosmétique",
    )
    frame = Frame(M, 1.9 * cm, W - 2 * M, H - 1.9 * cm - 1.9 * cm, id="body")
    doc.addPageTemplates([
        PageTemplate(id="cover", frames=[frame], onPage=draw_cover),
        PageTemplate(id="page", frames=[frame], onPage=draw_page),
    ])

    # page 1 = couverture (modèle "cover"), puis bascule sur le modèle "page"
    story = [NextPageTemplate("page"), Spacer(1, 1), PageBreak()] + build_story()
    doc.build(story)
    print(f"Écrit : {PDF} ({PDF.stat().st_size // 1024} Ko)")


if __name__ == "__main__":
    main()
