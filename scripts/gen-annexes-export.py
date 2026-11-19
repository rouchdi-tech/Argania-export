"""Génère les cinq annexes du dossier d'export, remplies avec les données
réelles de l'opération EXP-2026-014, puis les exporte en PNG.

Usage : python scripts/gen-annexes-export.py
Sortie : docs/dossier-export/annexes/*.png (150 dpi)

Dépendances : reportlab, pymupdf
"""

import tempfile
from pathlib import Path

import pymupdf
from reportlab.lib.colors import HexColor, Color, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "dossier-export" / "annexes"

W, H = A4

INK = HexColor("#1b2233")
NAVY = HexColor("#1f2a44")
MUTED = HexColor("#5f6675")
BORDER = HexColor("#b9bfca")
FILL = HexColor("#eef0f4")
ACCENT = HexColor("#742774")
ACCENT_SOFT = HexColor("#f3ebf7")
GOLD = HexColor("#8a6d1f")

# ---------------------------------------------------------------- données
SELLER = {
    "name": "ARGANIA COSMETIQUE SARL",
    "addr1": "Zone industrielle Ain Sebaa, Bd Chefchaouni",
    "addr2": "20250 Casablanca - Maroc",
    "ice": "002458719000047",
    "rc": "54435 - Casablanca",
    "if": "40218763",
    "patente": "35710214",
    "cnss": "9842136",
    "tel": "+212 5 22 34 56 78",
    "mail": "export@argania-cosmetique.ma",
}

BUYER = {
    "name": "BOTANIQUE & CO",
    "addr1": "14 rue de la Republique",
    "addr2": "69002 Lyon - France",
    "siret": "842 197 653 00024",
    "tva": "FR 42 842197653",
    "contact": "Service achats - M. L. Moreau",
    "tel": "+33 4 72 10 22 40",
}

OP = {
    "ref": "EXP-2026-014",
    "date": "02/11/2026",
    "incoterm": "FCA Casablanca",
    "qty": 1200,
    "unit": 24.00,
    "total": 28800.00,
    "net_kg": 360,
    "gross_kg": 500,
    "taxable_kg": 2331,
    "m3": 7.0,
    "cartons": 100,
    "pallets": 5,
    "eur_mad": 10.85,
    "bl": "ATF-2026-014",
    "vessel": "ATLAS STAR",
    "voyage": "V.26-11",
    "eur1": "EUR.1 MA 2026 000147",
}

DESIGNATION = "Huile d'argan cosmetique bio - 100 ml"
DESIGNATION_LONG = "HUILE D'ARGAN COSMETIQUE BIO 100 ML - FLACON VERRE AMBRE"


class Sheet:
    def __init__(self, path: Path):
        self.c = canvas.Canvas(str(path), pagesize=A4)
        self.path = path

    # y = distance depuis le haut de la page
    def y(self, v):
        return H - v

    def text(self, x, y, s, size=8, bold=False, color=INK, align="l", italic=False):
        # tolère l'alignement passé à la place de la couleur
        if isinstance(color, str) and color in ("l", "r", "c"):
            align, color = color, INK
        c = self.c
        if bold:
            font = "Helvetica-Bold"
        elif italic:
            font = "Helvetica-Oblique"
        else:
            font = "Helvetica"
        c.setFont(font, size)
        c.setFillColor(color)
        yy = self.y(y)
        if align == "r":
            c.drawRightString(x, yy, s)
        elif align == "c":
            c.drawCentredString(x, yy, s)
        else:
            c.drawString(x, yy, s)

    def rect(self, x, y, w, h, fill=None, stroke=BORDER, lw=0.6, radius=None):
        c = self.c
        bottom = self.y(y) - h
        if fill is not None:
            c.setFillColor(fill)
        if stroke is not None:
            c.setStrokeColor(stroke)
            c.setLineWidth(lw)
        if radius:
            c.roundRect(x, bottom, w, h, radius, stroke=0 if stroke is None else 1,
                        fill=0 if fill is None else 1)
        else:
            c.rect(x, bottom, w, h, stroke=0 if stroke is None else 1,
                   fill=0 if fill is None else 1)

    def hline(self, x1, y, x2, color=BORDER, lw=0.6):
        c = self.c
        c.setStrokeColor(color)
        c.setLineWidth(lw)
        c.line(x1, self.y(y), x2, self.y(y))

    def label(self, x, y, s, size=6.2):
        self.text(x, y, s, size=size, color=MUTED)

    def value(self, x, y, s, size=8, bold=True):
        self.text(x, y, s, size=size, bold=bold)

    def save(self):
        self.c.showPage()
        self.c.save()


# ---------------------------------------------------------------- 1. DUM
def draw_dum():
    s = Sheet(OUT / "_dum.pdf")
    M = 30
    right = W - M
    x0 = M + 300
    rw = right - x0

    # en-tête
    s.text(M, 34, "ROYAUME DU MAROC - MINISTERE DE L'ECONOMIE ET DES FINANCES", 7.4, True, NAVY)
    s.text(M, 44, "ADMINISTRATION DES DOUANES ET IMPOTS INDIRECTS", 7.4, True, NAVY)
    s.text(right, 33, "Mod. D.U.M 2014", 6.6, False, MUTED, "r")
    s.text(right, 45, "DECLARATION  072", 9, True, ACCENT, "r")

    # cadre principal (jusqu'au bas des signatures)
    s.rect(M, 54, right - M, 608, white, NAVY, 1.1)

    # ligne exportateur / RC / enregistrement
    s.rect(M, 54, 300, 46, FILL, BORDER)
    s.label(M + 5, 62, "2  Exportateur / Expediteur")
    s.value(M + 5, 74, SELLER["name"], 9)
    s.text(M + 5, 84, SELLER["addr1"], 7)
    s.text(M + 5, 94, SELLER["addr2"], 7)

    s.rect(x0, 54, 110, 46, None, BORDER)
    s.label(x0 + 5, 62, "N R.C")
    s.value(x0 + 5, 74, "54435")
    s.label(x0 + 5, 84, "Centre R.C")
    s.value(x0 + 5, 94, "61")

    s.rect(x0 + 110, 54, rw - 110, 46, FILL, BORDER)
    s.label(x0 + 115, 62, "A  ENREGISTREMENT")
    s.value(x0 + 115, 74, "0019285 G")
    s.value(x0 + 115, 84, "05/10/2016", 7, False)
    s.text(x0 + 115, 94, "Enregistree, acceptee", 5.6, False, MUTED)

    # destinataire
    s.rect(M, 100, 300, 62, FILL, BORDER)
    s.label(M + 5, 108, "8  Importateur / Destinataire")
    s.value(M + 5, 120, BUYER["name"], 9)
    s.text(M + 5, 130, BUYER["addr1"], 7)
    s.text(M + 5, 140, BUYER["addr2"], 7)
    s.text(M + 5, 152, "SIRET " + BUYER["siret"], 6.5, False, MUTED)

    s.rect(x0, 100, 110, 62, None, BORDER)
    s.label(x0 + 5, 108, "N R.C")
    s.value(x0 + 5, 120, "-")
    s.label(x0 + 5, 134, "Centre R.C")
    s.value(x0 + 5, 146, "-")

    s.rect(x0 + 110, 100, rw - 110, 62, None, BORDER)
    s.label(x0 + 115, 108, "9  Autre personne concernee")
    s.text(x0 + 115, 121, "DESTINATAIRE FINAL", 6.2, False, MUTED)
    s.value(x0 + 115, 135, BUYER["name"], 7.2)
    s.text(x0 + 115, 147, BUYER["addr2"], 6.4, False, MUTED)

    # declarant / pays
    s.rect(M, 162, 300, 44, None, BORDER)
    s.label(M + 5, 170, "10  Declarant")
    s.value(M + 5, 182, "TRANSIT SLIMANI", 8.5)
    s.text(M + 5, 193, "N agrement 1133 - Casablanca", 6.6, False, MUTED)
    s.text(M + 5, 202, "Representant en douane", 6.2, False, MUTED, italic=True)

    half = rw / 2
    s.rect(x0, 162, half, 22, None, BORDER)
    s.label(x0 + 4, 170, "11  Pays de provenance", 5.7)
    s.value(x0 + 4, 180, "MAROC  (MA)", 6.8)

    s.rect(x0 + half, 162, half, 22, None, BORDER)
    s.label(x0 + half + 4, 170, "13  Pays d'origine", 5.7)
    s.value(x0 + half + 4, 180, "MAROC  (MA)", 6.8)

    s.rect(x0, 184, rw, 22, None, BORDER)
    s.label(x0 + 4, 192, "14  Pays de destination", 5.7)
    s.value(x0 + 4, 202, "FRANCE  (FR)", 6.8)

    # transport / incoterm
    s.rect(M, 206, 300, 26, None, BORDER)
    s.label(M + 5, 214, "15  Moyen de transport")
    s.value(M + 5, 226, "ROUTIER", 7.5)

    s.rect(x0, 206, rw, 26, None, BORDER)
    s.label(x0 + 5, 214, "16  Conditions de livraison")
    s.value(x0 + 5, 226, "FCA  CASABLANCA", 7.5)

    # titre de transport / monnaie
    s.rect(M, 232, 300, 26, None, BORDER)
    s.label(M + 5, 240, "17  Nature et numero du titre de transport")
    s.value(M + 5, 251, "CMR 2026-014 - Atlas Freight", 6.8)

    third = rw / 3
    for i, (lbl, val) in enumerate([
        ("18  Monnaie", "EUR"),
        ("19  Taux", "10,85000"),
        ("20  Fret", "0,000"),
    ]):
        x = x0 + i * third
        s.rect(x, 232, third, 26, None, BORDER)
        s.label(x + 4, 240, lbl, 5.5)
        s.value(x + 4, 251, val, 6.8)

    # financiers
    s.rect(M, 258, 300, 26, None, BORDER)
    s.label(M + 5, 266, "22  Assurance")
    s.value(M + 5, 277, "Ad valorem - 0,35 %", 7)

    s.rect(x0, 258, rw, 26, ACCENT_SOFT, BORDER)
    s.label(x0 + 5, 266, "23  Valeur totale declaree")
    s.value(x0 + 5, 279, "28 800,00 EUR", 10)
    s.text(right - 6, 277, "312 480 MAD", 6.4, False, MUTED, "r")

    # désignation
    s.rect(M, 284, 159, 300, FILL, BORDER)
    s.label(M + 5, 292, "29  N d'ordre")
    s.value(M + 5, 304, "1", 9)
    s.label(M + 5, 320, "28  Colis et designation")
    s.text(M + 5, 332, "5 PALETTES", 7)
    s.text(M + 5, 341, "100 CARTONS", 7)
    s.label(M + 5, 360, "31  Valeur declaree")
    s.value(M + 5, 372, "28 800,00", 8)
    s.label(M + 5, 392, "35  Taux de decoits")
    s.text(M + 5, 403, "20 240", 7)

    s.rect(M + 159, 284, right - (M + 159), 300, None, BORDER)
    s.label(M + 164, 292, "30  Code marchandises")
    s.value(M + 164, 304, "1515.90.90.00", 8)
    s.label(x0 - 60, 292, "33  Poids net", 5.7)
    s.value(x0 - 60, 304, "360,00 kg", 7.4)
    s.label(x0 + 40, 292, "34  Poids brut", 5.7)
    s.value(x0 + 40, 304, "500,00 kg", 7.4)

    s.hline(M + 164, 312, right - 2)
    s.text(M + 164, 324, "HUILE D'ARGAN COSMETIQUE BIO 100 ML", 7.4, True)
    s.text(M + 164, 335, "Flacon verre ambre - bouchon compte-gouttes - etiquette Argania", 6.4, False, MUTED)
    s.text(M + 164, 345, "Origine Maroc - Code lot LOT-AR-2026-014 - 12 flacons / carton", 6.4, False, MUTED)

    # liquidation (exonération export)
    s.text(M + 164, 370, "B  LIQUIDATION DES DROITS ET TAXES", 7, True, NAVY)
    s.rect(M + 164, 378, right - (M + 164), 18, FILL, BORDER)
    s.text(M + 170, 390, "Type", 5.8, True, MUTED)
    s.text(M + 260, 390, "Base d'imposition", 5.8, True, MUTED)
    s.text(M + 410, 390, "Taux", 5.8, True, MUTED)
    s.text(right - 8, 390, "Montant", 5.8, True, MUTED, "r")
    s.text(M + 170, 408, "Exportation - exoneration totale", 6.8, False, MUTED)
    s.text(right - 8, 408, "0,00", 7.6, True, INK, "r")

    s.hline(M + 164, 424, right - 2)
    s.label(M + 164, 434, "37  Declaration sommaire / Document precedent")
    s.text(M + 164, 445, "Neant", 7)

    s.hline(M + 164, 460, right - 2)
    s.text(M + 164, 472, "Total general", 8, True, NAVY)
    s.text(right - 8, 472, "0,00", 9, True, INK, "r")

    # signature
    cw = (right - M) / 3
    for i in range(3):
        s.rect(M + i * cw, 584, cw, 78, None, BORDER)
    s.text(M + 8, 596, "Le soumissionnaire", 7, True, MUTED)
    s.text(M + 8, 620, SELLER["name"], 7.2, True)
    s.text(M + 8, 631, "Casablanca, le " + OP["date"], 6.4, False, MUTED)
    s.text(M + 8, 648, "Cachet et signature", 6, False, MUTED, italic=True)

    s.text(M + cw + 8, 596, "La caution", 7, True, MUTED)
    s.text(M + cw + 8, 620, "Neant", 7.2, True)

    s.text(M + 2 * cw + 8, 596, "Le declarant", 7, True, MUTED)
    s.text(M + 2 * cw + 8, 620, "TRANSIT SLIMANI", 7.2, True)
    s.text(M + 2 * cw + 8, 631, "Agrement 1133", 6.4, False, MUTED)

    s.text(M, 700, "Modele d'illustration rempli avec les donnees fictives de l'operation "
                   "EXP-2026-014 - ne constitue pas une declaration en douane valide.",
           6, False, MUTED, italic=True)
    s.save()


# ---------------------------------------------------------------- 2. facture
def draw_facture():
    s = Sheet(OUT / "_facture.pdf")
    M = 46
    right = W - M

    # bandeau
    s.rect(0, 0, W, 120, NAVY, None)
    s.text(M, 52, "FACTURE", 40, True, white)
    s.text(right, 50, "N  EXP-2026-014", 11, True, white, "r")
    s.text(right, 66, "Date : 02/11/2026", 9, False, HexColor("#c8cede"), "r")
    s.text(right, 80, "Reglement : LC a vue (70 %) + acompte 30 %", 8.5, False, HexColor("#c8cede"), "r")
    s.rect(0, 120, W, 4, ACCENT, None)

    y = 150
    s.text(M, y, "EMETTEUR", 7, True, MUTED)
    s.text(M, y + 16, SELLER["name"], 11, True, INK)
    s.text(M, y + 29, SELLER["addr1"], 8)
    s.text(M, y + 40, SELLER["addr2"], 8)
    s.text(M, y + 55, f"ICE : {SELLER['ice']}", 7, False, MUTED)
    s.text(M, y + 65, f"RC : {SELLER['rc']}   IF : {SELLER['if']}", 7, False, MUTED)
    s.text(M, y + 75, f"Tel : {SELLER['tel']}", 7, False, MUTED)
    s.text(M, y + 85, SELLER["mail"], 7, False, MUTED)

    xr = W / 2 + 20
    s.text(xr, y, "A L'ATTENTION DE", 7, True, MUTED)
    s.text(xr, y + 16, BUYER["name"], 11, True, INK)
    s.text(xr, y + 29, BUYER["addr1"], 8)
    s.text(xr, y + 40, BUYER["addr2"], 8)
    s.text(xr, y + 55, f"SIRET : {BUYER['siret']}", 7, False, MUTED)
    s.text(xr, y + 65, f"TVA : {BUYER['tva']}", 7, False, MUTED)
    s.text(xr, y + 75, BUYER["contact"], 7, False, MUTED)

    # conditions
    s.rect(M, y + 100, right - M, 24, FILL, None, radius=3)
    s.text(M + 8, y + 114, f"Incoterm : {OP['incoterm']} (Incoterms 2020)", 7.5, True, NAVY)
    s.text(W / 2 + 20, y + 114, "Reglement : 30 % a la commande, 70 % credit documentaire", 7.5, True, NAVY)

    # tableau
    ty = y + 140
    s.rect(M, ty, right - M, 26, NAVY, None)
    s.text(M + 10, ty + 17, "DESCRIPTION", 7.5, True, white)
    s.text(M + 330, ty + 17, "QTE", 7.5, True, white, "r")
    s.text(M + 400, ty + 17, "P.U. (EUR)", 7.5, True, white, "r")
    s.text(right - 12, ty + 17, "TOTAL (EUR)", 7.5, True, white, "r")

    row_h = 44
    s.rect(M, ty + 26, right - M, row_h, white, BORDER)
    s.text(M + 10, ty + 42, DESIGNATION, 8.5, True)
    s.text(M + 10, ty + 54, "Flacon verre ambre 100 ml - bouchon compte-gouttes - etiquette Argania", 7, False, MUTED)
    s.text(M + 10, ty + 63, "Origine : Maroc - Code lot LOT-AR-2026-014 - 12 flacons / carton", 7, False, MUTED)
    s.text(M + 330, ty + 42, "1 200", 8.5, False, INK, "r")
    s.text(M + 400, ty + 42, "24,00", 8.5, False, INK, "r")
    s.text(right - 12, ty + 42, "28 800,00", 8.5, True, INK, "r")

    # totaux
    by = ty + 26 + row_h + 12
    lines = [
        ("Sous-total HT", "28 800,00"),
        ("TVA (exportation exoneree - 0 %)", "0,00"),
    ]
    for i, (lbl, val) in enumerate(lines):
        s.text(M + 300, by + i * 15, lbl, 8, False, MUTED)
        s.text(right - 12, by + i * 15, val, 8.5, False, INK, "r")

    tot_y = by + 38
    s.rect(M + 290, tot_y, right - (M + 290), 30, ACCENT, None, radius=3)
    s.text(M + 300, tot_y + 20, "TOTAL A PAYER", 9, True, white)
    s.text(right - 12, tot_y + 20, "28 800,00 EUR", 11, True, white, "r")

    # mentions
    my = tot_y + 60
    s.text(M, my, "Mentions", 7, True, MUTED)
    notes = [
        "Exoneration de TVA : exportation de biens hors du territoire national (art. 92 du CGI marocain).",
        "Prix FCA Casablanca - Incoterms 2020 : la marchandise est mise a disposition au point convenu.",
        "Paiement : 30 % (8 640,00 EUR) a la commande, solde 70 % (20 160,00 EUR) par credit documentaire",
        "irrevocable confirme a vue, emis par la banque de l'acheteur et notifie a Argania.",
        "Domiciliation bancaire : Attijariwafa Bank - Agence Casablanca Ain Sebaa - compte 007 780 000123456789.",
    ]
    for i, n in enumerate(notes):
        s.text(M, my + 14 + i * 11, "- " + n, 7, False, MUTED)

    s.hline(M, my + 80, right)
    s.text(M, my + 94, "Merci de votre confiance.", 8, True, NAVY)
    s.text(right, my + 94, "Argania Cosmetique SARL", 8, False, MUTED, "r")

    s.text(M, 808, "Modele d'illustration - donnees fictives de l'operation EXP-2026-014.",
           6, False, MUTED, italic=True)
    s.save()


# ---------------------------------------------------------------- 3. CMR
def draw_cmr():
    s = Sheet(OUT / "_cmr.pdf")
    M = 30
    right = W - M

    s.rect(M, 30, right - M, 54, NAVY, None)
    s.text(M + 12, 54, "LETTRE DE VOITURE INTERNATIONALE", 12.5, True, white)
    s.text(M + 12, 70, "Convention CMR - transport routier de marchandises", 7.2, False, HexColor("#c8cede"))
    s.text(right - 12, 52, "CMR N 2026-014", 10.5, True, white, "r")
    s.text(right - 12, 68, "Exemplaire expediteur", 6.8, False, HexColor("#c8cede"), "r")

    s.rect(M, 94, 250, 72, FILL, BORDER)
    s.label(M + 6, 104, "1  EXPEDITEUR")
    s.value(M + 6, 118, SELLER["name"], 8.5)
    s.text(M + 6, 128, SELLER["addr1"], 6.8)
    s.text(M + 6, 137, SELLER["addr2"], 6.8)
    s.text(M + 6, 149, f"ICE {SELLER['ice']}", 6.2, False, MUTED)

    s.rect(M + 250, 94, right - M - 250, 72, None, BORDER)
    s.label(M + 256, 104, "2  DESTINATAIRE")
    s.value(M + 256, 118, BUYER["name"], 8.5)
    s.text(M + 256, 128, BUYER["addr1"], 6.8)
    s.text(M + 256, 137, BUYER["addr2"], 6.8)
    s.text(M + 256, 149, f"SIRET {BUYER['siret']}", 6.2, False, MUTED)

    s.rect(M, 166, 250, 40, None, BORDER)
    s.label(M + 6, 175, "3  LIEU DE PRISE EN CHARGE")
    s.value(M + 6, 188, "Casablanca - Ain Sebaa (MA)", 7.4)
    s.text(M + 6, 198, "02/11/2026 - 09:15", 6.6, False, MUTED)

    s.rect(M + 250, 166, right - M - 250, 40, None, BORDER)
    s.label(M + 256, 175, "4  LIEU DE LIVRAISON")
    s.value(M + 256, 188, "Lyon - Botanique & Co (FR)", 7.4)
    s.text(M + 256, 198, "Prevu 09/11/2026 - livre 10/11/2026", 6.6, False, MUTED)

    s.rect(M, 206, 250, 46, FILL, BORDER)
    s.label(M + 6, 215, "5  DOCUMENTS JOINTS")
    for k, d in enumerate(["Facture EXP-2026-014", "Liste de colisage", "Certificat EUR.1", "Certificat bio"]):
        s.text(M + 6, 227 + k * 8, "- " + d, 6.4)

    s.rect(M + 250, 206, right - M - 250, 46, None, BORDER)
    s.label(M + 256, 215, "6  COLIS / 7  POIDS BRUT")
    s.value(M + 256, 228, "100 cartons - 5 palettes", 7.4)
    s.text(M + 256, 240, "500,000 kg - 7,000 m3", 7)

    ty = 262
    s.rect(M, ty, right - M, 20, NAVY, None)
    s.text(M + 6, ty + 13, "8  DESIGNATION DES MARCHANDISES", 6.4, True, white)
    s.text(right - 90, ty + 13, "POIDS / VOLUME", 6.4, True, white, "r")
    ry = ty + 20
    s.rect(M, ry, right - M, 54, white, BORDER)
    s.text(M + 6, ry + 16, "HUILE D'ARGAN COSMETIQUE BIO 100 ML", 7.6, True)
    s.text(M + 6, ry + 28, "Flacon verre ambre - 12 flacons / carton - palette NIMP-15", 6.6, False, MUTED)
    s.text(M + 6, ry + 40, "Code lot LOT-AR-2026-014 - origine Maroc - non dangereux", 6.6, False, MUTED)
    s.text(right - 6, ry + 16, "500,000 kg", 8, True, INK, "r")
    s.text(right - 6, ry + 30, "7,000 m3", 7.4, False, INK, "r")

    iy = 346
    s.rect(M, iy, 250, 50, None, BORDER)
    s.label(M + 6, iy + 9, "13  INSTRUCTIONS DE L'EXPEDITEUR")
    s.text(M + 6, iy + 23, "Incoterm FCA Casablanca", 7)
    s.text(M + 6, iy + 33, "Fret collect - assurance ad valorem 0,35 %", 6.6, False, MUTED)
    s.text(M + 6, iy + 43, "Livraison entrepot Botanique & Co, Lyon", 6.6, False, MUTED)

    s.rect(M + 250, iy, right - M - 250, 50, None, BORDER)
    s.label(M + 256, iy + 9, "16  TRANSPORTEUR")
    s.value(M + 256, iy + 23, "ATLAS FREIGHT", 8)
    s.text(M + 256, iy + 35, "Groupage routier - Tanger Med / Algeciras", 6.6, False, MUTED)
    s.text(M + 256, iy + 45, "Vehicule 19 t - 5 palettes", 6.6, False, MUTED)

    ey = 406
    s.rect(M, ey, right - M, 34, FILL, BORDER)
    s.label(M + 6, ey + 10, "21  ETABLI A")
    s.text(M + 6, ey + 24, "Casablanca, le 02/11/2026", 7.4)

    sy = 500
    cw = (right - M) / 2 - 6
    s.rect(M, sy, cw, 120, None, BORDER)
    s.text(M + 8, sy + 14, "22  SIGNATURE ET CACHET DE L'EXPEDITEUR", 6, True, MUTED)
    s.text(M + 8, sy + 34, SELLER["name"], 7.2, True)
    s.text(M + 8, sy + 102, "Cachet et signature", 6, False, MUTED, italic=True)

    s.rect(M + cw + 12, sy, cw, 120, None, BORDER)
    s.text(M + cw + 20, sy + 14, "23  SIGNATURE ET CACHET DU TRANSPORTEUR", 6, True, MUTED)
    s.text(M + cw + 20, sy + 34, "ATLAS FREIGHT", 7.2, True)
    s.text(M + cw + 20, sy + 102, "Date : 02/11/2026", 6, False, MUTED, italic=True)

    s.rect(M, sy + 136, right - M, 60, ACCENT_SOFT, BORDER)
    s.text(M + 8, sy + 150, "24  MARCHANDISE RECUE", 6, True, MUTED)
    s.text(M + 8, sy + 166, "Lyon, le 10/11/2026 - reserves : 2 cartons ecrases sur 100 (2 % des colis), produit intact.", 6.8)
    s.text(M + 8, sy + 180, "PV de reception signe + photos.", 6.4, False, MUTED)

    s.text(M, 800, "Modele d'illustration - donnees fictives de l'operation EXP-2026-014 - "
                   "ne constitue pas un titre de transport valide.", 6, False, MUTED, italic=True)
    s.save()


# ---------------------------------------------------------------- 4. colisage
def draw_colisage():
    s = Sheet(OUT / "_colisage.pdf")
    M = 40
    right = W - M

    s.text(M, 60, "LISTE DE COLISAGE", 22, True, NAVY)
    s.text(right, 52, "Operation EXP-2026-014", 9, True, ACCENT, "r")
    s.text(right, 64, "Date : 02/11/2026", 8, False, MUTED, "r")
    s.hline(M, 72, right, NAVY, 1.2)

    # entêtes
    y = 84
    s.rect(M, y, right - M, 96, None, BORDER)
    rows = [
        ("DESTINATAIRE", BUYER["name"] + "\n" + BUYER["addr1"] + "\n" + BUYER["addr2"]),
        ("EXPEDITEUR", SELLER["name"] + "\n" + SELLER["addr1"] + "\n" + SELLER["addr2"]),
    ]
    s.text(M + 6, y + 14, "DESTINATAIRE", 6.2, True, MUTED)
    s.text(M + 6, y + 28, BUYER["name"], 8.2, True)
    s.text(M + 6, y + 39, BUYER["addr1"], 7)
    s.text(M + 6, y + 49, BUYER["addr2"], 7)
    s.text(M + 6, y + 66, "EXPEDITEUR", 6.2, True, MUTED)
    s.text(M + 6, y + 80, SELLER["name"], 8.2, True)
    s.text(M + 6, y + 90, SELLER["addr1"] + " - " + SELLER["addr2"], 6.6)

    infos = [
        ("DATE D'EXPEDITION", "02/11/2026"),
        ("EXPEDITION VIA", "Maritime - Casablanca > Algeciras > Lyon"),
        ("FCA POINT D'EMBARQUEMENT", "Casablanca (Ain Sebaa)"),
        ("COMPTE N", "CLI-BC-2026-014"),
        ("COMMANDE N", "CMD-2026-014"),
        ("DEPARTEMENT", "Export"),
    ]
    for i, (lbl, val) in enumerate(infos):
        yy = y + 10 + i * 14
        s.text(W / 2 + 30, yy, lbl, 5.8, True, MUTED)
        s.text(W / 2 + 150, yy, val, 7, False, INK)

    # tableau
    ty = 196
    s.rect(M, ty, right - M, 20, NAVY, None)
    cols = [M, M + 62, M + 122, M + 182, M + 330, M + 402, M + 474, right]
    heads = ["QTE CMDEE", "QTE EXPEDIEE", "NBR PRODUITS", "DESIGNATION",
             "POIDS UNIT.", "POIDS TOTAL", "TOTAL m3"]
    for i, h in enumerate(heads):
        s.text(cols[i] + 4, ty + 13, h, 5.9, True, white)

    ry = ty + 20
    s.rect(M, ry, right - M, 30, white, BORDER)
    vals = ["1 200", "1 200", "100", "Huile d'argan bio 100 ml", "0,300 kg", "360,000 kg", "7,000"]
    for i, v in enumerate(vals):
        s.text(cols[i] + 4, ry + 18, v, 6.6, i == 3, INK)

    # lignes vides
    empty_y = ry + 30
    for k in range(12):
        s.rect(M, empty_y + k * 18, right - M, 18, None, BORDER)

    # totaux
    tot_y = empty_y + 12 * 18
    s.rect(M, tot_y, right - M, 22, FILL, BORDER)
    s.text(M + 62 + 4, tot_y + 14, "TOTAUX", 6.4, True, NAVY)
    s.text(cols[4] + 4, tot_y + 14, "", 6.4)
    s.text(cols[5] + 4, tot_y + 14, "360,000 kg", 6.8, True)
    s.text(cols[6] + 4, tot_y + 14, "7,000 m3", 6.8, True)

    # commentaires
    cy = tot_y + 40
    s.text(M, cy, "COMMENTAIRES", 6.4, True, MUTED)
    s.rect(M, cy + 6, right - M, 82, None, BORDER)
    comments = [
        "5 palettes bois 1200 x 800 mm, traitement NIMP-15 (marquage HT), 20 cartons par palette.",
        "100 cartons double cannelure, 12 flacons par carton, film etirable et cornieres d'angle.",
        "Poids brut total 500 kg - poids net 360 kg - volume total 7,000 m3.",
        "Marchandise non dangereuse (huile vegetale) - aucune declaration ADR/IMDG requise.",
        "Colis conforme a la facture EXP-2026-014 et au BL ATF-2026-014.",
    ]
    for i, cm in enumerate(comments):
        s.text(M + 8, cy + 20 + i * 12, "- " + cm, 6.8, False, INK)

    # signatures
    sy = cy + 104
    s.rect(M, sy, (right - M) / 2 - 6, 56, None, BORDER)
    s.rect(W / 2 + 6, sy, (right - M) / 2 - 6, 56, None, BORDER)
    s.text(M + 8, sy + 14, "PREPARE PAR (EXPEDITEUR)", 6, True, MUTED)
    s.text(M + 8, sy + 30, SELLER["name"], 7.4, True)
    s.text(M + 8, sy + 44, "Cachet et signature", 6, False, MUTED, italic=True)
    s.text(W / 2 + 14, sy + 14, "RECU PAR (TRANSPORTEUR)", 6, True, MUTED)
    s.text(W / 2 + 14, sy + 30, "ATLAS FREIGHT LINES", 7.4, True)
    s.text(W / 2 + 14, sy + 44, "Date : 03/11/2026", 6, False, MUTED, italic=True)

    s.text(M, 805, "Modele d'illustration - donnees fictives de l'operation EXP-2026-014.",
           6, False, MUTED, italic=True)
    s.save()


# ---------------------------------------------------------------- 5. ONSSA
def draw_onssa():
    s = Sheet(OUT / "_onssa.pdf")
    M = 34
    right = W - M
    cw = right - M

    s.text(M, 32, "ROYAUME DU MAROC", 8.2, True, NAVY)
    s.text(M, 43, "OFFICE NATIONAL DE SECURITE SANITAIRE DES PRODUITS ALIMENTAIRES", 7.2, True, NAVY)
    s.text(M, 53, "ONSSA - Division de la securite sanitaire des produits alimentaires - Casablanca-Settat", 6, False, MUTED)
    s.text(right, 36, "CERTIFICAT N", 6, False, MUTED, "r")
    s.text(right, 50, "ONSSA/CS/2026/014-AR", 10.5, True, ACCENT, "r")
    s.hline(M, 62, right, NAVY, 1)

    s.rect(M, 70, cw, 58, NAVY, None)
    s.text(M + 14, 96, "CERTIFICAT SANITAIRE POUR L'EXPORTATION", 15.5, True, white)
    s.text(M + 14, 114, "Huile d'argan - usage cosmetique - denree transformee - origine Maroc", 7.2, False, HexColor("#c8cede"))
    s.text(right - 14, 114, "Exemplaire original", 6.8, False, HexColor("#c8cede"), "r")

    # 1 exportateur / 2 destinataire
    s.rect(M, 136, 259, 76, FILL, BORDER)
    s.label(M + 5, 146, "1  EXPORTATEUR")
    s.value(M + 5, 159, SELLER["name"], 8.6)
    s.text(M + 5, 170, SELLER["addr1"], 6.8)
    s.text(M + 5, 179, SELLER["addr2"], 6.8)
    s.text(M + 5, 190, "ICE " + SELLER["ice"], 6.2, False, MUTED)
    s.text(M + 5, 200, "Agrement ONSSA 06/EXP/2024/1187", 6.2, False, MUTED)

    s.rect(M + 263, 136, 264, 76, None, BORDER)
    s.label(M + 268, 146, "2  DESTINATAIRE")
    s.value(M + 268, 159, BUYER["name"], 8.6)
    s.text(M + 268, 170, BUYER["addr1"], 6.8)
    s.text(M + 268, 179, BUYER["addr2"], 6.8)
    s.text(M + 268, 190, "SIRET " + BUYER["siret"], 6.2, False, MUTED)
    s.text(M + 268, 200, BUYER["contact"], 6.2, False, MUTED)

    # 3 marchandise / 4 origine
    s.rect(M, 218, 340, 92, None, BORDER)
    s.label(M + 5, 228, "3  MARCHANDISE")
    s.value(M + 5, 242, "HUILE D'ARGAN COSMETIQUE BIO 100 ML", 7.6)
    s.text(M + 5, 253, "Flacon verre ambre 100 ml - 12 flacons / carton", 6.6)
    s.text(M + 5, 264, "Code SH 1515.90.90.00 - lot LOT-AR-2026-014", 6.6, False, MUTED)
    s.text(M + 5, 278, "1 200 flacons - 100 cartons - 5 palettes", 6.6)
    s.text(M + 5, 289, "Net 360 kg - brut 500 kg - 7,000 m3", 6.6, False, MUTED)
    s.text(M + 5, 302, "Temperature ambiante - marchandise non dangereuse", 6, False, MUTED, italic=True)

    s.rect(M + 344, 218, 183, 92, FILL, BORDER)
    s.label(M + 349, 228, "4  ORIGINE ET UNITE")
    s.text(M + 349, 242, "Maroc", 7.6, True)
    s.text(M + 349, 253, "Extraction : Essaouira", 6.4, False, MUTED)
    s.text(M + 349, 263, "Conditionnement : Casablanca", 6.4, False, MUTED)
    s.text(M + 349, 277, "Unite agreee", 6.2, False, MUTED)
    s.value(M + 349, 288, "UC-2026-014", 7.4)

    # 5 analyses du lot
    ty = 324
    s.rect(M, ty, cw, 19, NAVY, None)
    s.text(M + 6, ty + 13, "5  ANALYSES DU LOT", 6.6, True, white)
    s.text(M + 250, ty + 13, "RESULTAT", 6.2, True, white)
    s.text(right - 6, ty + 13, "LIMITE / REFERENCE", 6.2, True, white, "r")
    analyses = [
        ("Aspect", "Limpide, jaune dore", "Conforme"),
        ("Odeur et saveur", "Franche, sans rancissement", "Conforme"),
        ("Acidite libre (acide oleique)", "0,32 %", "0,50 % max"),
        ("Indice de peroxyde", "3,8 meq O2/kg", "10 max"),
        ("Indice de refraction (20 C)", "1,4690", "1,4650 - 1,4720"),
        ("Matieres insolubles", "0,04 %", "0,10 % max"),
        ("Corps etrangers", "Absence", "Absence"),
        ("Analyse microbiologique", "Conforme", "ISO 21149 / 17516"),
        ("Metaux lourds (Pb, Cd, As)", "Conforme", "0,5 ppm max"),
    ]
    for k, (par, val, lim) in enumerate(analyses):
        y = ty + 19 + k * 18
        s.rect(M, y, cw, 18, FILL if k % 2 == 0 else None, BORDER, 0.4)
        s.text(M + 6, y + 12, par, 6.6, False, INK)
        s.text(M + 250, y + 12, val, 6.6, True, INK)
        s.text(right - 6, y + 12, lim, 6.4, False, MUTED, "r")

    # 6 attestation
    ay = 516
    s.rect(M, ay, cw, 96, ACCENT_SOFT, BORDER)
    s.text(M + 8, ay + 15, "6  ATTESTATION", 6.4, True, MUTED)
    for i, ln in enumerate([
        "Nous certifions que les produits designes ci-dessus ont ete produits, controles et",
        "emballes dans un etablissement agree, conformement a la loi 28-07 relative a la securite",
        "sanitaire des produits alimentaires et aux normes en vigueur. Ils sont propres a",
        "l'exportation vers la France et ne presentent aucun risque pour le consommateur.",
    ]):
        s.text(M + 8, ay + 31 + i * 12, ln, 7.2, False, INK)

    # 7 validite
    vy = 628
    s.rect(M, vy, cw, 28, FILL, BORDER)
    s.label(M + 8, vy + 11, "7  VALIDITE")
    s.text(M + 8, vy + 24, "Six mois - jusqu'au 02/05/2027 - pour un seul envoi (1 200 flacons).", 7, False, INK)

    # 8 et 9 signatures
    sy = 686
    half = (cw - 12) / 2
    s.rect(M, sy, half, 104, None, BORDER)
    s.text(M + 8, sy + 14, "8  LE DIRECTEUR REGIONAL", 6.2, True, MUTED)
    s.text(M + 8, sy + 28, "ONSSA - Casablanca-Settat", 7.2, True)
    s.text(M + 8, sy + 92, "Cachet et signature", 6, False, MUTED, italic=True)

    s.rect(M + half + 12, sy, half, 104, None, BORDER)
    s.text(M + half + 20, sy + 14, "9  VISA DU SERVICE EXPORT", 6.2, True, MUTED)
    s.text(M + half + 20, sy + 28, "Casablanca, le " + OP["date"], 7.2, True)
    s.text(M + half + 20, sy + 92, "Nom, visa et cachet du responsable", 6, False, MUTED, italic=True)

    s.text(M, 812, "Modele d'illustration rempli avec les donnees fictives de l'operation EXP-2026-014 -",
           6, False, MUTED, italic=True)
    s.text(M, 822, "ne constitue pas un certificat sanitaire officiel - aucun systeme ONSSA n'est connecte.",
           6, False, MUTED, italic=True)
    s.save()


# ---------------------------------------------------------------- rendu
def render(pdf_path: Path, png_path: Path, dpi: int = 150):
    doc = pymupdf.open(pdf_path)
    pix = doc[0].get_pixmap(dpi=dpi)
    pix.save(png_path)
    doc.close()
    pdf_path.unlink(missing_ok=True)
    print(f"{png_path.name}  {pix.width}x{pix.height}")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = [
        (draw_dum, OUT / "_dum.pdf", "01-DUM-declaration-douane.png"),
        (draw_facture, OUT / "_facture.pdf", "02-facture.png"),
        (draw_cmr, OUT / "_cmr.pdf", "03-cmr-lettre-de-voiture.png"),
        (draw_colisage, OUT / "_colisage.pdf", "04-liste-de-colisage.png"),
        (draw_onssa, OUT / "_onssa.pdf", "05-certificat-onssa.png"),
    ]
    for fn, pdf, out_name in jobs:
        fn()
        if not pdf.exists():
            raise SystemExit(f"PDF temporaire introuvable : {pdf}")
        render(pdf, OUT / out_name)
    print("Annexes regenerees.")


if __name__ == "__main__":
    main()
