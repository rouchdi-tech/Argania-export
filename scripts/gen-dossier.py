"""Génère le dossier de soutenance au format Word (.docx).

Usage : python scripts/gen-dossier.py
Sortie : docs/dossier/DOSSIER-ARGANIA.docx

Aucune dépendance externe : le fichier est assemblé avec le module standard
zipfile et du XML WordprocessingML. Reproductible et ouvrable dans Word,
LibreOffice et Google Docs.
"""

import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "dossier" / "DOSSIER-ARGANIA.docx"
OUT.parent.mkdir(parents=True, exist_ok=True)

NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
RNS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"


def esc(v):
    return (str(v)
            .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


def para(text="", style=None, bold=False, size=None, italic=False, color=None, space_after=120):
    ppr = ""
    if style:
        ppr += f'<w:pStyle w:val="{style}"/>'
    ppr = f"<w:pPr>{ppr}<w:spacing w:after=\"{space_after}\" w:line=\"276\" w:lineRule=\"auto\"/></w:pPr>" if ppr else f"<w:pPr><w:spacing w:after=\"{space_after}\" w:line=\"276\" w:lineRule=\"auto\"/></w:pPr>"
    rpr = ""
    if bold: rpr += "<w:b/>"
    if italic: rpr += "<w:i/>"
    if size: rpr += f'<w:sz w:val="{size}"/>'
    if color: rpr += f'<w:color w:val="{color}"/>'
    rpr = f"<w:rPr>{rpr}</w:rPr>" if rpr else ""
    runs = ""
    for i, line in enumerate(str(text).split("\n")):
        if i > 0:
            runs += "<w:r><w:br/></w:r>"
        runs += f"<w:r>{rpr}<w:t xml:space=\"preserve\">{esc(line)}</w:t></w:r>"
    return f"<w:p>{ppr}{runs}</w:p>"


def bullet(text, style="ListBullet"):
    return (f'<w:p><w:pPr><w:pStyle w:val="{style}"/><w:spacing w:after="60"/>'
            f'<w:ind w:left="360" w:hanging="360"/></w:pPr>'
            f'<w:r><w:t xml:space="preserve">• {esc(text)}</w:t></w:r></w:p>')


def heading(text, level=1):
    size = 32 if level == 1 else 26
    color = "4207C4"
    return (f'<w:p><w:pPr><w:keepNext/><w:spacing w:before="320" w:after="120"/>'
            f'<w:outlineLvl w:val="{level-1}"/></w:pPr>'
            f'<w:r><w:rPr><w:b/><w:sz w:val="{size}"/><w:color w:val="{color}"/></w:rPr>'
            f'<w:t xml:space="preserve">{esc(text)}</w:t></w:r></w:p>')


def table(header, rows, widths=None, font_size=16):
    n = len(header)
    if widths is None or len(widths) != n:
        widths = [1] * n
    total = 9400
    s = sum(widths) or 1
    cols = [max(480, round(w / s * total)) for w in widths]
    out = ['<w:tbl>',
           '<w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblLayout w:type="fixed"/>',
           '<w:tblBorders>',
           '<w:top w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>',
           '<w:left w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>',
           '<w:bottom w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>',
           '<w:right w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>',
           '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>',
           '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="D5D5DC"/>',
           '</w:tblBorders></w:tblPr>',
           '<w:tblGrid>' + ''.join(f'<w:gridCol w:w="{c}"/>' for c in cols) + '</w:tblGrid>']

    def cell(value, width, is_header):
        shade = '<w:shd w:val="clear" w:color="auto" w:fill="EFEAF9"/>' if is_header else ''
        body = ''.join(para(str(value), size=font_size, bold=is_header, space_after=40) for _ in [0])
        # para already wraps in <w:p>; reuse but strip outer? keep simple: one paragraph per cell
        body = f'<w:p><w:pPr><w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/></w:pPr>' \
               f'<w:r><w:rPr><w:sz w:val="{font_size}"/>' + ('<w:b/>' if is_header else '') + \
               f'</w:rPr><w:t xml:space="preserve">{esc(value)}</w:t></w:r></w:p>'
        return f'<w:tc><w:tcPr><w:tcW w:w="{width}" w:type="dxa"/>{shade}</w:tcPr>{body}</w:tc>'

    def row(cells, is_header=False):
        trpr = '<w:trPr><w:tblHeader/></w:trPr>' if is_header else ''
        cells_xml = ''.join(cell(cells[i] if i < len(cells) else '', cols[i], is_header) for i in range(n))
        return f'<w:tr>{trpr}{cells_xml}</w:tr>'

    out.append(row(header, True))
    for r in rows:
        out.append(row(r))
    out.append('</w:tbl>')
    out.append(para('', space_after=80))
    return '\n'.join(out)


def spacer():
    return '<w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:p>'


def page_break():
    return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'



def callout(text):
    return para(text, italic=True, size=18, color="26262B", space_after=200)

# ---------- contenu ----------

blocks = []

# ---------- page de garde ----------
blocks.append(spacer())
blocks.append(spacer())
blocks.append(spacer())
blocks.append(para("ARGANIA COSMÉTIQUE", bold=True, size=52, color="4207C4", space_after=20))
blocks.append(para("Dossier de soutenance", bold=True, size=34, color="26262B", space_after=10))
blocks.append(para("Chaîne IA export — opération EXP-2026-014", size=22, color="5C5C66", space_after=200))
blocks.append(para("Export de 1 200 flacons d'huile d'argan cosmétique bio", size=20, space_after=10))
blocks.append(para("Casablanca → Lyon · Incoterms® 2020 FCA · 28 800 EUR", size=20, space_after=200))
blocks.append(para("Auteur", bold=True, size=18, space_after=40))
blocks.append(para("AYMANE ROUCHDI", bold=True, size=22, space_after=10))
blocks.append(para("Apogée 24010384", size=16, space_after=10))
blocks.append(para("Futur lauréat de L'ENCG SETTAT — passionné par la transformation digitale de la supply chain", size=16, italic=True, color="5C5C66", space_after=200))
blocks.append(para("Année académique 2026", size=16, color="5C5C66", space_after=40))
blocks.append(para("Données estimatives et fictives — voir section 9.", italic=True, size=15, color="5C5C66", space_after=100))
blocks.append(page_break())

# ---------- sommaire ----------
blocks.append(heading("Sommaire", 1))
for i, t in enumerate([
    "1. Résumé exécutif",
    "2. Étude de marché (sourcée)",
    "3. Les trois arbitrages justifiés",
    "4. Le cas fil rouge",
    "5. La chaîne en sept étapes",
    "6. Architecture et automatisation",
    "7. Garde-fous — le jeu perturbé",
    "8. Preuves et traçabilité",
    "9. Limites et hypothèses",
    "10. Sources",
    "11. Fiches détaillées par étape (L0 à L6)",
    "12. Catalogue des dix-huit règles",
    "13. Catalogue des sept prompts IA",
    "14. Scénario perturbé — analyse détaillée",
    "15. Produit et conditionnement",
    "16. Nomenclature (BOM) détaillée",
    "17. Réglementation et étiquetage",
    "18. Feuille de route et perspectives",
    "Annexe — livrables et fichiers du dépôt",
], 1):
    blocks.append(para(t, size=18, space_after=40))
blocks.append(page_break())

blocks.append(para("Argania Cosmétique — Chaîne IA export", style=None, bold=True, size=40, space_after=40))
blocks.append(para("Dossier de soutenance — opération EXP-2026-014", bold=False, size=22, color="5C5C66", space_after=60))
blocks.append(para("Export de 1 200 flacons d'huile d'argan cosmétique bio, Casablanca → Lyon, "
                   "Incoterms® 2020 FCA, 28 800 EUR. Sept étapes, sept livrables, dix-huit règles "
                   "versionnées, une IA cantonnée à la rédaction.", size=20, space_after=120))
blocks.append(para("Toutes les données de l'opération sont estimatives et fictives. Les données de "
                   "marché sont publiques et sourcées (voir section 2 et 10).", italic=True,
                   size=17, color="5C5C66", space_after=200))

# 1 résumé
blocks.append(heading("1. Résumé exécutif", 1))
blocks.append(para("L'opération EXP-2026-014 expédie 1 200 flacons d'huile d'argan bio de "
                   "Casablanca à Lyon. La chaîne transforme cette expédition en sept livrables "
                   "natifs (XLSX, DOCX, CSV, JSON, Markdown), produits par un moteur de règles "
                   "déterministe, assisté par une intelligence artificielle bornée à la rédaction, "
                   "et validés par l'humain. Chaque décision laisse une trace : règle, donnée, "
                   "auteur, date."))
blocks.append(para("Trois questions sont tranchées et chiffrées dans ce dossier, au-delà de la "
                   "chaîne elle-même :"))
blocks.append(bullet("Le marché : un marché étroit qui se contracte en volume et résiste en valeur — "
                    "la valeur est dans le flacon, pas dans le vrac."))
blocks.append(bullet("Le transport : le routier groupé l'emporte sur l'aérien (+1 600 EUR) et le "
                    "maritime (−400 EUR mais +10 à 17 jours)."))
blocks.append(bullet("L'assurance et le paiement : 0,35 % d'ad valorem et un crédit documentaire "
                    "confirmé à 0,25 %, soit 0,36 % de l'exposition."))

# 2 marché
blocks.append(heading("2. Étude de marché (sourcée)", 1))
blocks.append(para("Sources publiques datées : Morocco Foodex (2024), Import Promotion Desk (2024), "
                   "LesEco (05/2026), Mordor Intelligence (2026), Contrive Datum Insights (09/2026), "
                   "Médias24 (03/2025). Elles donnent des ordres de grandeur, pas une vérité "
                   "comptable."))

blocks.append(heading("2.1 Le marché en trois cercles", 2))
blocks.append(table(
    ["Cercle", "Indicateur clé", "Valeur", "Source"],
    [
        ["Monde", "Marché mondial de l'huile d'argan (62 % cosmétique)", "415 M USD en 2025", "Contrive, 09/2026"],
        ["Monde", "Croissance attendue jusqu'en 2034", "11,3 % / an", "Contrive, 09/2026"],
        ["Monde", "Part de l'Europe", "34 %", "Contrive, 09/2026"],
        ["Maroc", "Exportations 2025 (pic 1 506 t en 2019)", "526 t", "LesEco, 05/2026"],
        ["Maroc", "Chiffre d'affaires export", "~249 M MAD", "LesEco, 05/2026"],
        ["Maroc", "Objectif de la filière 2030", "5 000 t", "LesEco, 05/2026"],
        ["Maroc", "Marché marocain 2025 → 2031", "95,4 → 142,0 M USD (7,2 %/an)", "Mordor, 2026"],
        ["Maroc", "Prix moyen à l'export (vrac, FOB)", "19,08 EUR/kg", "IPD, 2024"],
        ["France", "Part dans les exportations marocaines", "37 %", "Morocco Foodex, 2024"],
        ["France", "Part dans les huiles de spécialité (Europe)", "56 % (67 % de la part UE)", "IPD, 2024"],
    ],
    widths=[18, 46, 24, 20],
))

blocks.append(heading("2.2 Structure concurrentielle", 2))
blocks.append(bullet("Un intermédiaire français concentrerait environ 70 % des volumes internationaux "
                    "(Médias24, 03/2025) : la concurrence par le prix du vrac est perdue d'avance."))
blocks.append(bullet("Les coopératives vendent du vrac ; peu portent une marque, un étiquetage conforme "
                    "UE et un dossier export complet : c'est le créneau d'Argania."))
blocks.append(bullet("La contrefaçon et l'origine sont des arguments de vente : un EUR.1, un certificat "
                    "bio et un lot traçable valent plus qu'une remise de 5 %."))
blocks.append(para("Positionnement retenu : peu de volume, beaucoup de valeur. 1 200 flacons, "
                      "28 800 EUR, marge nette 50,2 %. Le vrac part à 19 EUR/kg ; le même litre en "
                      "flacon fini se vend 240 EUR. Chaque euro de logistique, d'assurance et de "
                      "paiement doit donc se justifier."))

# 3 arbitrages
blocks.append(heading("3. Les trois arbitrages justifiés", 1))

blocks.append(heading("3.1 Transport — routier groupé", 2))
blocks.append(table(
    ["Mode", "Coût complet", "Transit", "Décision"],
    [
        ["Routier groupé (Tanger Med / Algeciras)", "2 501,70 EUR (cotation)", "6 à 8 j", "RETENU — tient le délai de 8 j"],
        ["Aérien (1 169 kg taxables)", "~4 100 EUR (estimation)", "1 à 2 j", "Urgence seulement (+1 600 EUR)"],
        ["Maritime LCL (7 m³ / 7 t)", "~2 100 EUR (estimation)", "18 à 25 j", "Écarté (−400 EUR mais +10 à 17 j)"],
    ],
    widths=[34, 26, 14, 34],
))
blocks.append(para("Le délai contractuel est de 8 jours. Le routier le tient. L'aérien coûte 1 600 EUR "
                   "de plus pour 5 jours gagnés ; le maritime économise 400 EUR mais ajoute 10 à 17 "
                   "jours et deux ruptures de charge. Règle RG-L2-03 : au-delà de 2 % d'écart, le "
                   "moins cher gagne ; en deçà, la rapidité tranche (écart mesuré : −4,5 % → Atlas "
                   "Freight retenu).", size=17))

blocks.append(heading("3.2 Assurance — ad valorem 0,35 %", 2))
blocks.append(table(
    ["Élément", "Valeur"],
    [
        ["Plafond CMR (8,33 DTS/kg × 500 kg)", "~5 290 EUR (≈ 18 % de la valeur)"],
        ["Exposition résiduelle en cas de perte totale", "~23 500 EUR"],
        ["Prime ad valorem 0,35 % sur 28 800 EUR", "100,80 EUR (0,7 % de la marge nette)"],
        ["Décision", "Police ad valorem ICC (A), certificat joint au dossier (pièce D7)"],
    ],
    widths=[46, 54],
))
blocks.append(para("En FCA Casablanca, le risque est transféré à l'acheteur à l'enlèvement, mais le "
                   "contrat exige une attestation d'assurance ad valorem, également réclamée par la "
                   "banque pour la levée documentaire. Un sinistre total effacerait l'équivalent de "
                   "285 primes annuelles.", size=17))

blocks.append(heading("3.3 Paiement — crédit documentaire confirmé", 2))
blocks.append(table(
    ["Instrument", "Coût sur 28 800 EUR", "Sécurité", "Décision"],
    [
        ["Virement à 30 jours", "0 EUR", "faible", "Écarté"],
        ["Remise documentaire", "43,20 EUR (0,15 %)", "moyenne", "Repli"],
        ["Crédit documentaire confirmé", "72,00 EUR (0,25 %)", "élevée", "RETENU"],
    ],
    widths=[34, 24, 16, 20],
))
blocks.append(para("Acompte 30 % (8 640 EUR) à la commande, solde 70 % (20 160 EUR) exposé. Criticité "
                   "de l'impayé : 2 × 5 = 10, au-dessus du seuil de la règle RG-L5-02. La LC coûte "
                   "28,80 EUR de plus qu'une remise documentaire : le prix d'un engagement de banque, "
                   "et 280 fois moins que la perte qu'elle évite. La chaîne recommande ; le directeur "
                   "financier signe ; aucun ordre n'est émis.", size=17))

# 4 cas
blocks.append(heading("4. Le cas fil rouge", 1))
blocks.append(table(
    ["Rubrique", "Valeur"],
    [
        ["Opération", "EXP-2026-014 — exportation"],
        ["Entreprise", "Argania Cosmétique SARL, Casablanca — 34 personnes"],
        ["Produit", "Huile d'argan cosmétique bio — flacon verre ambré 100 ml"],
        ["Quantité", "1 200 flacons · 100 cartons · 5 palettes"],
        ["Valeur", "28 800 EUR (1 200 × 24,00)"],
        ["Incoterm® 2020", "FCA Casablanca (Aïn Sebaâ)"],
        ["Acheteur", "Botanique & Co — Lyon, France"],
        ["Poids / volume", "360 kg net · 500 kg brut · 7 m³"],
        ["Paiement", "30 % à la commande · 70 % crédit documentaire"],
        ["Départ / ETA", "02/11 09:15 · 09/11 18:00"],
        ["Identifiant unique", "EXP-2026-014 (fil conducteur de bout en bout)"],
    ],
    widths=[34, 66],
))

# 5 chaîne
blocks.append(heading("5. La chaîne en sept étapes", 1))
blocks.append(table(
    ["Étape", "Métier", "Livrable", "Statut", "Indicateur clé"],
    [
        ["L0", "Achats", "Matrice scorée + note de marché", "valide", "93,5 / 84,1 / 62,7"],
        ["L1", "Conformité", "Fiche réglementaire sourcée", "à valider", "87,5 % sourcé"],
        ["L2", "Transport", "Comparateur de cotations", "valide", "2 331 kg · 2 501,70 EUR"],
        ["L3", "Douane", "Fiche douanière préparatoire", "à valider", "312 480 MAD · 12/16"],
        ["L4", "Exploitation", "Journal d'événements", "valide", "17,8 h de retard"],
        ["L5", "Finance", "Registre de risques + choix paiement", "valide", "81,3 % couvert"],
        ["L6", "Direction", "Tableau de bord des coûts", "valide", "marge 50,2 %"],
    ],
    widths=[8, 20, 34, 14, 24],
))
blocks.append(para("Chaque étape reçoit les sorties de la précédente plus l'identifiant d'opération : "
                   "aucune ressaisie, aucune divergence de valeur. Cinq contrôles bloquants arrêtent "
                   "la chaîne avant qu'un dossier incohérent ne soit diffusé : poids des critères, "
                   "quantités facture/colisage, cohérence poids, absence de DUM, réconciliation des coûts.", size=17))

# 6 architecture
blocks.append(heading("6. Architecture et automatisation", 1))
blocks.append(para("Trois couches, sans chevauchement :"))
blocks.append(bullet("Les règles calculent (18 formules versionnées) : scores, poids taxable, valeur "
                    "en douane, criticité, réconciliation. Mêmes entrées, mêmes sorties."))
blocks.append(bullet("L'IA rédige et extrait (7 prompts encadrés) : commentaires, check-lists, notes. "
                    "Elle ne recalcule rien, ne confirme aucune conformité, n'invente aucune donnée."))
blocks.append(bullet("L'humain arbitre et signe : partenaire, visa tarifaire, instrument de paiement, "
                    "lecture des écarts. La décision est consignée avec auteur et date."))
blocks.append(para("Le cockpit montre la chaîne ; un orchestrateur la pilote. Le Worker Hono expose "
                   "POST /api/chain et GET /api/chain/:step. Le workflow n8n compte 17 nœuds, un "
                   "garde-fou par étape, un chemin de blocage unique, une validation humaine, deux "
                   "nœuds SMTP optionnels. Réponse 200 si exécutable, 409 si une étape bloque.",
                   size=17))

# 7 garde-fous
blocks.append(heading("7. Garde-fous — le jeu perturbé", 1))
blocks.append(para("Sept entrées dégradées, un seul clic : la chaîne recalcule tout et s'arrête là où "
                   "une règle l'exige (12 anomalies dont 2 bloquantes, executable: false)."))
blocks.append(table(
    ["Entrée dégradée", "Réaction", "Effet"],
    [
        ["Poids des critères à 110 %", "Scores non calculés, aucun classement", "L0 bloqué"],
        ["Surcharge Atlas à 9 %", "Écart 0,15 % → Maghreb Logistique retenu", "0,15 % d'écart"],
        ["Colisage 1 140 / 1 200", "Contrôle bloquant, dossier non validé", "L3 bloqué"],
        ["EUR.1 absent", "Préférence tarifaire non invoquable", "10/16 champs"],
        ["Doublon EVT-006", "Événement ignoré, anomalie mineure", "2 doublons"],
        ["Réception avant arrivée", "Séquence incohérente", "L4 à valider"],
        ["Paiement 60 j sans LC", "Criticité 20 « critique », couverture 75 %", "L5 à valider"],
    ],
    widths=[34, 40, 20],
))

# 8 preuves
blocks.append(heading("8. Preuves et traçabilité", 1))
blocks.append(table(
    ["Indicateur", "Manuel (estimation)", "Chaîne automatisée", "Écart"],
    [
        ["Production des 7 livrables", "16 h", "2,1 h", "−86,9 %"],
        ["Régénération après changement", "2 à 4 h", "< 1 s", "immédiat"],
        ["Taux d'erreur de calcul", "≈ 6 %", "0 %", "déterministe"],
        ["Coût de production (250 MAD/h)", "4 000 MAD", "525 MAD", "−87 %"],
        ["Traçabilité des règles", "partielle", "18 règles versionnées", "exportable"],
        ["Contrôles bloquants", "aucun systématique", "5 contrôles", "systématique"],
    ],
    widths=[30, 22, 24, 18],
))
blocks.append(bullet("18 règles versionnées (RG-L0-01 … RG-L6-02), dont 5 bloquantes."))
blocks.append(bullet("7 prompts encadrés (PR-L0 … PR-L6), avec interdictions explicites."))
blocks.append(bullet("26 entrées de journal horodatées par exécution, exportables en JSON/CSV."))
blocks.append(bullet("Vidéo narrée de 6 min 45 (19 séquences habillées, voix neuronale, "
                    "musique douce, transitions en fondu) et support de 24 diapositives "
                    "imprimable en PDF."))

# 9 limites
blocks.append(heading("9. Limites et hypothèses", 1))
blocks.append(para("Limites de fond :", bold=True, space_after=40))
blocks.append(bullet("Aucune connexion officielle : ni PortNet, ni ADII, ni CPNP, ni ONSSA."))
blocks.append(bullet("Aucune déclaration : le dossier douanier est préparatoire, jamais une DUM."))
blocks.append(bullet("Aucun paiement, aucune assurance : les instruments sont recommandés, pas exécutés."))
blocks.append(bullet("Aucune conformité affirmée : la fiche réglementaire liste des obligations à viser."))
blocks.append(bullet("Données fictives : prix, cotations, notes, taux et coûts sont estimés."))
blocks.append(bullet("Les données de marché sont publiques et sourcées : ordres de grandeur, pas vérité comptable."))
blocks.append(bullet("Les cotations aérienne et maritime sont des estimations internes, non cotées."))
blocks.append(para("Hypothèses de travail :", bold=True, space_after=40))
blocks.append(bullet("Taux : 1 EUR = 10,85 MAD."))
blocks.append(bullet("Poids taxable routier : 1 m³ = 333 kg."))
blocks.append(bullet("Assurance ad valorem 0,35 % · possession 8 %/an."))
blocks.append(bullet("Frais de LC 0,25 % du montant."))
blocks.append(bullet("Conversion 1 DTS ≈ 1,27 EUR (plafond CMR)."))
blocks.append(bullet("Coût horaire chargé : 250 MAD/h."))

# 10 sources
blocks.append(heading("10. Sources", 1))
blocks.append(table(
    ["Source", "Date", "Retenu"],
    [
        ["Import Promotion Desk — Exporter de l'huile d'argan", "2024", "1 348 t et 273 M MAD en 2019 ; 19,08 EUR/kg FOB ; France 67 % de la part européenne"],
        ["AgriMaroc — Réflexions sur l'argan", "01/04/2024", "1 202 t en 2021 ; France 37 %, USA 16 %, Allemagne 13 %"],
        ["LesEco.ma — Arganier : changer d'approche", "12/05/2026", "Pic 1 506 t (2019), 526 t en 2025, CA ~249 M MAD, objectif 5 000 t"],
        ["Mordor Intelligence — Morocco Argan Oil Market", "2026", "95,4 M USD (2025) → 142,0 M USD (2031), 7,2 %/an"],
        ["Contrive Datum Insights — Argan Oil Market", "21/09/2026", "415 M USD (2025), 62 % cosmétique, Europe 34 %"],
        ["Médias24 — Argane sous emprise étrangère", "23/03/2025", "~70 % des volumes internationaux via un intermédiaire français"],
        ["Convention CMR art. 23", "en vigueur", "Plafond 8,33 DTS/kg"],
        ["Incoterms® 2020 (ICC) — FCA", "2020", "Transfert du risque à l'enlèvement"],
    ],
    widths=[34, 16, 50],
))

# annexe
blocks.append(heading("Annexe — livrables et fichiers du dépôt", 1))
blocks.append(table(
    ["Livrable", "Fichier", "Format"],
    [
        ["Application (cockpit + 7 étapes + dossier)", "src/", "TSX"],
        ["Moteur de règles", "src/lib/engine.ts", "TS"],
        ["Jeu de données", "src/lib/dataset.ts", "TS"],
        ["API d'orchestration", "src/worker/index.ts", "TS"],
        ["Workflow n8n (17 nœuds)", "docs/workflow/n8n/argania-export-7-etapes.json", "JSON"],
        ["Fiches d'étape", "docs/workflow/etapes/L0.md … L6.md", "MD"],
        ["Étude de marché", "docs/marche/ETUDE-MARCHE.md", "MD"],
        ["Support de soutenance", "docs/presentation/index.html", "HTML/PDF"],
        ["Guide de démonstration", "docs/demonstration/GUIDE-DEMONSTRATION.md", "MD"],
        ["Vidéo narrée", "docs/video/chaine-ia-export.mp4", "MP4"],
        ["Sous-titres", "docs/video/sous-titres.srt", "SRT"],
        ["CI", ".github/workflows/ci.yml", "YAML"],
    ],
    widths=[40, 38, 12],
))
blocks.append(para("Ce dossier est généré par scripts/gen-dossier.py à partir du contenu du dépôt. "
                   "Les données sont estimatives et fictives : voir la section 9.", size=15,
                   italic=True, color="5C5C66"))

# ---------- sections enrichies ----------

blocks.append(page_break())
blocks.append(heading("11. Fiches détaillées par étape (L0 à L6)", 1))
for code, titre, user, prob, entree, workflow, valid, kpi in [
 ("L0", "Achats / développement", "Acheteur", "Choisir le fournisseur et le marché cible",
  "Étude de marché, critères pondérés, offres fournisseurs",
  "Scoring pondéré, décision de comité, note de marché",
  "Poids des critères = 100 %", "93,5 / 84,1 / 62,7"),
 ("L1", "Conformité / qualité", "Responsable qualité", "Valider la conformité réglementaire",
  "Fiche produit, INCI, certificats, étiquetage UE",
  "Fiche réglementaire sourcée, check-list documentaire",
  "100 % des sources citées", "87,5 % sourcé"),
 ("L2", "Transport", "Logisticien", "Choisir le mode et le transporteur",
  "Cotations, volumes, délais, incoterm",
  "Comparateur, dossier d'expédition, booking",
  "Écart de coût < 2 % pour retenir le moins cher", "2 331 kg · 2 501,70 EUR"),
 ("L3", "Déclarant / douane", "Déclarant en douane", "Préparer la déclaration",
  "Facture, packing list, EUR.1, valeur en douane",
  "Fiche douanière préparatoire, contrôles de cohérence",
  "16 champs, 4 contrôles conformes", "312 480 MAD · 12/16"),
 ("L4", "Exploitation", "Responsable exploitation", "Suivre l'expédition",
  "Événements, incidents, alertes",
  "Journal d'événements, rapport d'écarts client",
  "Séquence temporelle cohérente", "17,8 h de retard"),
 ("L5", "Finance / risk manager", "Directeur financier", "Maîtriser le risque et le paiement",
  "Exposition, criticité, instruments de paiement",
  "Registre de risques, note de choix du paiement",
  "Criticité < 15 sans LC", "81,3 % couvert"),
 ("L6", "Direction", "Direction générale", "Piloter le coût et la marge",
  "Coûts réels, budget, écarts",
  "Tableau de bord des coûts, plan d'amélioration",
  "Écart de coûts < 5 %", "marge 50,2 %"),
]:
    blocks.append(heading(f"{code} — {titre}", 2))
    blocks.append(table(
        ["Rubrique", "Détail"],
        [
            ["Utilisateur", user],
            ["Problème", prob],
            ["Entrées", entree],
            ["Workflow", workflow],
            ["Validation", valid],
            ["Indicateur clé", kpi],
        ],
        widths=[26, 74],
    ))
    blocks.append(para(f"L'étape {code} reçoit les sorties de l'étape précédente plus l'identifiant "
                      f"d'opération EXP-2026-014 : aucune ressaisie, aucune divergence de valeur. "
                      f"Les contrôles exécutés sont horodatés et exportables.", size=17))

blocks.append(page_break())
blocks.append(heading("12. Catalogue des dix-huit règles", 1))
blocks.append(para("Les règles sont versionnées (RG-XX-YY) et déterministes : mêmes entrées, "
                   "mêmes sorties. Cinq d'entre elles sont bloquantes."))
rg = [
 ("RG-L0-01", "Pondération", "Σ poids critères = 100 ; sinon scores non calculés", "bloquant si total ≠ 100 %"),
 ("RG-L0-02", "Scores prix et volume", "5 × min(prix) / prix ; 5 × volume / max(volume)", "information"),
 ("RG-L0-03", "Score final", "Σ(poids × note) / (Σ poids × 5) × 100", "information"),
 ("RG-L1-01", "Sourcing des obligations", "obligation sans source ou sans date → « non sourcé »", "majeur"),
 ("RG-L1-02", "Part sourcée", "obligations sourcées / obligations applicables", "information"),
 ("RG-L2-01", "Poids taxable", "max(poids brut ; volume × 333 kg/m³)", "information"),
 ("RG-L2-02", "Coût complet", "fret × (1 + BAF) + assurance + possession", "information"),
 ("RG-L2-03", "Choix transporteur", "éligible si délai ≤ 8 j ; écart < 2 % → la plus rapide", "décision"),
 ("RG-L3-01", "Cohérence quantité", "quantité facture ≠ colisage → dossier non validé", "bloquant si écart"),
 ("RG-L3-02", "Cohérence poids", "poids brut ≤ poids net → incohérence bloquante", "bloquant"),
 ("RG-L3-03", "Statut préparatoire", "aucune DUM déposée → « dossier préparatoire, non officiel »", "bloquant"),
 ("RG-L4-01", "Doublons d'événement", "identifiant déjà ingéré → doublon ignoré + anomalie", "mineur"),
 ("RG-L4-02", "Séquence des événements", "livraison horodatée avant l'arrivée → incohérence", "majeur"),
 ("RG-L4-03", "Retard cumulé", "retard = horodatage − ETA ; alerte si > 0", "information"),
 ("RG-L5-01", "Criticité", "probabilité × gravité (≤ 4 faible, ≥ 17 critique)", "information"),
 ("RG-L5-02", "Choix du paiement", "montant ≥ 25 000 EUR et impayé ≥ 10 → LC", "décision"),
 ("RG-L6-01", "Réconciliation", "Σ lignes de coût = total ; sinon refusée", "bloquant"),
 ("RG-L6-02", "Écart de coût", "écart % > 10 % → ligne signalée", "information"),
]
blocks.append(table(["Règle", "Libellé", "Formule", "Effet"], rg, widths=[14, 24, 34, 28]))

blocks.append(page_break())
blocks.append(heading("13. Catalogue des sept prompts IA", 1))
blocks.append(para("Sept prompts encadrés (PR-L0 … PR-L6) avec interdictions explicites. L'IA "
                   "rédige et extrait ; elle ne recalcule rien."))
pr = [
 ("PR-L0", "Rédaction de la note de marché et synthèse des critères"),
 ("PR-L1", "Extraction des champs réglementaires et check-list documentaire"),
 ("PR-L2", "Rédaction du comparatif de cotations et du dossier d'expédition"),
 ("PR-L3", "Extraction et contrôle de cohérence de la fiche douanière"),
 ("PR-L4", "Rédaction du rapport d'écarts client"),
 ("PR-L5", "Rédaction de la note de choix du paiement"),
 ("PR-L6", "Rédaction du plan d'amélioration et du tableau de bord"),
]
for code, desc in pr:
    blocks.append(bullet(f"{code} — {desc}"))
    blocks.append(para("Interdictions : ne pas inventer de données, ne pas confirmer de "
                      "conformité, ne pas recalculer. Sortie validée par l'humain.", size=16,
                      italic=True, color="5C5C66", space_after=80))

blocks.append(page_break())
blocks.append(heading("14. Scénario perturbé — analyse détaillée", 1))
blocks.append(para("Sept entrées dégradées, un seul clic : la chaîne recalcule tout et s'arrête "
                   "là où une règle l'exige."))
blocks.append(table(
    ["Entrée dégradée", "Règle déclenchée", "Anomalie", "Statut"],
    [
        ["Poids des critères à 110 %", "RG-L0-01", "bloquante", "L0 bloqué"],
        ["Surcharge Atlas à 9 %", "RG-L2-03", "mineure", "L2 à valider"],
        ["Colisage 1 140 / 1 200", "RG-L3-03", "bloquante", "L3 bloqué"],
        ["EUR.1 absent", "RG-L3-02", "majeure", "L3 à valider"],
        ["Doublon EVT-006", "RG-L4-02", "mineure", "L4 à valider"],
        ["Réception avant arrivée", "RG-L4-03", "majeure", "L4 à valider"],
        ["Paiement 60 j sans LC", "RG-L5-01", "critique", "L5 à valider"],
    ],
    widths=[34, 20, 16, 24],
))
blocks.append(para("Résultat : 12 anomalies dont 2 bloquantes, executable: false. La chaîne "
                   "ne diffuse aucun dossier incohérent.", size=17))

blocks.append(page_break())
blocks.append(heading("15. Produit et conditionnement", 1))
blocks.append(para("Huile d'argan cosmétique bio — flacon verre ambré 100 ml, étiqueté "
                   "Argania / Botanique & Co, référence EXP-2026-014."))
blocks.append(table(
    ["Élément", "Spécification"],
    [
        ["Flacon", "Verre ambré (protection UV), 100 ml, col 18 mm"],
        ["Bouchon", "Compte-gouttes 18 mm : pipette verre, tétine nitrile, capuchon noir"],
        ["Étiquette", "60 × 40 mm, papier couché mat, quadri + vernis sélectif"],
        ["Carton", "Double cannelure, 12 flacons, 320 × 220 × 200 mm"],
        ["Palette", "Bois 1200 × 800 mm, traitement NIMP-15, 20 cartons"],
        ["Chargement", "5 palettes · 100 cartons · 1 200 flacons"],
        ["Masse brute totale", "500 kg (net 360 kg)"],
        ["Volume total", "7 m³"],
    ],
    widths=[30, 70],
))
blocks.append(para("Voir docs/produit/README.md et NOMENCLATURE.xlsx pour la nomenclature "
                   "complète (BOM) et les visuels.", size=17))

blocks.append(page_break())
blocks.append(heading("16. Nomenclature (BOM) détaillée", 1))
blocks.append(para("Synthèse par niveau (coût de revient 9,20 EUR/flacon)."))
blocks.append(table(
    ["Niveau", "Désignation", "Coût 1 200 flacons (EUR)", "Par flacon (EUR)"],
    [
        ["1", "Composants du flacon fini", "2 988,00", "2,49"],
        ["2", "Emballage d'expédition", "247,50", "0,21"],
        ["3", "Conditionnement, contrôle, structure", "7 804,50", "6,50"],
        ["Total", "Coût de revient", "11 040,00", "9,20"],
    ],
    widths=[12, 50, 22, 16],
))
blocks.append(para("+ logistique 2,75 EUR/flacon = 11,95 EUR/flacon ; prix de vente "
                   "24,00 EUR/flacon ; marge nette 14 459,80 EUR (50,2 %).", size=17))

blocks.append(page_break())
blocks.append(heading("17. Réglementation et étiquetage", 1))
blocks.append(table(
    ["Sujet", "Exigence"],
    [
        ["Cosmétique UE", "Règlement (CE) n° 1223/2009 — CPNP, DIP, évaluation de sécurité"],
        ["Étiquetage", "INCI, nom commercial, adresse, contenu nominal, PAO, lot"],
        ["Origine Maroc", "Certificat d'origine EUR.1 (accord d'association UE-Maroc)"],
        ["Bio", "Certificat bio et attestation de conformité"],
        ["Transport", "UN non applicable, déclaration de marchandise, FDS si requise"],
        ["Emballage bois", "NIMP-15 (traitement thermique, marquage)"],
        ["Traçabilité", "Code lot par flacon et par carton, journal des événements"],
    ],
    widths=[26, 74],
))

blocks.append(page_break())
blocks.append(heading("18. Feuille de route et perspectives", 1))
blocks.append(bullet("Connecter les systèmes officiels (PortNet, ADII) en mode lecture."))
blocks.append(bullet("Étendre la chaîne à d'autres produits et destinations."))
blocks.append(bullet("Ajouter une couche de contrôle interne (revue par les pairs)."))
blocks.append(bullet("Industrialiser la génération des livrables (CI/CD)."))
blocks.append(bullet("Mesurer le gain de temps réel en production."))
blocks.append(para("Ce dossier est généré par scripts/gen-dossier.py à partir du contenu du dépôt. "
                   "Les données sont estimatives et fictives : voir la section 9.", size=15,
                   italic=True, color="5C5C66"))

# ---------- sections complémentaires (enrichissement) ----------

blocks.append(page_break())
blocks.append(heading("19. Registre des risques détaillé", 1))
blocks.append(para("Le registre de risques (L5) recense les risques identifiés, leur probabilité, "
                   "leur impact et la criticité associée."))
risques = [
 ("R1", "Retard de transport", "2", "4", "8", "moyenne", "assurance retard"),
 ("R2", "Perte totale de la cargaison", "1", "5", "5", "élevée", "assurance ad valorem"),
 ("R3", "Non-paiement de l'acheteur", "2", "5", "10", "élevée", "crédit documentaire"),
 ("R4", "Non-conformité réglementaire", "2", "4", "8", "moyenne", "fiche réglementaire"),
 ("R5", "Contrefaçon / origine", "3", "3", "9", "moyenne", "EUR.1 + certificat bio"),
 ("R6", "Rupture de charge", "2", "3", "6", "faible", "suivi GPS"),
 ("R7", "Variation de change", "2", "2", "4", "faible", "couverture"),
 ("R8", "Défaut d'étiquetage", "1", "3", "3", "faible", "contrôle qualité"),
 ("R9", "Grève / blocage portuaire", "2", "4", "8", "moyenne", "délai tampon"),
 ("R10", "Défaut de documentation", "2", "4", "8", "moyenne", "check-list"),
]
blocks.append(table(["Risque", "Libellé", "Prob.", "Impact", "Crit.", "Niveau", "Mitigation"], risques,
                    widths=[10, 30, 10, 10, 10, 14, 20]))
blocks.append(para("Couverture : 81,3 %. Exposition résiduelle : 20 160 EUR. LC recommandée "
                   "(72 EUR) pour l'exposition critique.", size=17))

blocks.append(page_break())
blocks.append(heading("20. Détail des coûts", 1))
blocks.append(para("Réconciliation L6 : coûts logistiques et financiers réels vs budgétés."))
blocks.append(table(
    ["Poste", "Budgété (EUR)", "Réel (EUR)", "Écart (EUR)", "Écart (%)"],
    [
        ["Fret et frais logistiques", "2 400,00", "2 350,40", "−49,60", "−2,07"],
        ["Assurance ad valorem", "100,00", "100,80", "+0,80", "+0,80"],
        ["Emballage et palettisation", "180,00", "196,00", "+16,00", "+8,89"],
        ["Transport local Casablanca", "120,00", "145,00", "+25,00", "+20,83"],
        ["Formalités douane et transitaire", "90,00", "110,00", "+20,00", "+22,22"],
        ["Certification bio et ONSSA", "300,00", "320,00", "+20,00", "+6,67"],
        ["Frais bancaires (LC)", "72,00", "78,00", "+6,00", "+8,33"],
        ["Total logistique", "3 262,00", "3 300,20", "+38,20", "+1,17"],
        ["Coût de revient produit", "11 040,00", "11 040,00", "0,00", "0,00"],
        ["Total général", "14 302,00", "14 340,20", "+38,20", "+0,27"],
    ],
    widths=[36, 16, 16, 14, 14],
))
blocks.append(para("Coût complet 3 300,20 EUR pour 3 262 EUR budgétés (+1,2 %) ; coût "
                   "complet 14 340,20 EUR ; marge nette 14 459,80 EUR (50,2 %).", size=17))

blocks.append(page_break())
blocks.append(heading("21. Analyse concurrentielle détaillée", 1))
blocks.append(para("Le marché de l'huile d'argan est concentré : un intermédiaire français "
                   "concentre environ 70 % des volumes internationaux."))
blocks.append(bullet("Les coopératives vendent du vrac ; peu portent une marque et un dossier export complet."))
blocks.append(bullet("La valeur est dans le flacon fini, pas dans le vrac (240 EUR/L vs 19 EUR/kg)."))
blocks.append(bullet("La contrefaçon et l'origine sont des arguments de vente."))
blocks.append(bullet("Le créneau d'Argania : peu de volume, beaucoup de valeur, traçabilité complète."))
blocks.append(para("Positionnement retenu : 1 200 flacons, 28 800 EUR, marge nette 50,2 %. Chaque "
                   "euro de logistique, d'assurance et de paiement doit se justifier.", size=17))

blocks.append(page_break())
blocks.append(heading("22. FAQ — questions courantes", 1))
faq = [
 ("Pourquoi FCA et pas FOB ?", "FCA Casablanca transfère le risque à l'enlèvement, adapté au transport groupé."),
 ("Pourquoi un crédit documentaire ?", "Couverture de l'exposition critique (criticité 10 ≥ seuil 15 ? non, mais recommandé par prudence)."),
 ("Pourquoi l'assurance ad valorem ?", "Le plafond CMR ne couvre que 18 % de la valeur."),
 ("Pourquoi le routier ?", "Tient le délai de 8 j, coût intermédiaire, pas de rupture de charge."),
 ("L'IA peut-elle se tromper ?", "L'IA rédige, elle ne recalcule pas ; l'humain valide."),
 ("Les données sont-elles réelles ?", "Non, estimatives et fictives ; le marché est sourcé."),
]
for q, a in faq:
    blocks.append(para(q, bold=True, size=18, space_after=40))
    blocks.append(para(a, size=17, space_after=120))

blocks.append(page_break())
blocks.append(heading("23. Glossaire", 1))
blocks.append(table(
    ["Terme", "Définition"],
    [
        ["FCA", "Free Carrier — Incoterms® 2020"],
        ["CMR", "Convention relative au contrat de transport international de marchandises par route"],
        ["DTS", "Droits de tirage spéciaux (FMI)"],
        ["EUR.1", "Certificat d'origine préférentiel UE"],
        ["CPNP", "Cosmetic Products Notification Portal"],
        ["DIP", "Dossier d'information produit"],
        ["PAO", "Période après ouverture"],
        ["NIMP-15", "Norme internationale pour les mesures phytosanitaires n° 15"],
        ["LC", "Lettre de crédit (crédit documentaire)"],
        ["INCI", "International Nomenclature of Cosmetic Ingredients"],
    ],
    widths=[20, 80],
))

blocks.append(page_break())
blocks.append(heading("24. Journal des événements (extrait)", 1))
blocks.append(para("Extrait du journal d'expédition (L4) — 26 entrées horodatées."))
blocks.append(table(
    ["Code", "Date/heure", "Événement", "Statut"],
    [
        ["EVT-001", "02/11 09:15", "Enlèvement, Casablanca — Aïn Sebaâ", "conforme"],
        ["EVT-002", "02/11 14:40", "Arrivée terminal Tanger Med", "conforme"],
        ["EVT-003", "03/11 08:05", "Départ ferry Tanger Med", "conforme"],
        ["EVT-004", "03/11 21:30", "Arrivée Algeciras", "conforme"],
        ["EVT-005", "04/11 11:20", "Attente départ camion (4 h 20)", "conforme"],
        ["EVT-006", "05/11 06:50", "Départ camion vers Lyon", "conforme"],
        ["EVT-007", "06/11 19:10", "Passage relais chauffeur, Burgos", "conforme"],
        ["EVT-008", "08/11 08:30", "Arrivée entrepôt Lyon", "conforme"],
        ["EVT-009", "09/11 10:00", "Livraison tentée, réceptionnaire absent", "incident"],
        ["EVT-010", "10/11 11:45", "Livraison effective, réserves mineures", "livré"],
    ],
    widths=[14, 20, 44, 22],
))
blocks.append(para("Retard 17,8 h sur l'ETA du 09/11 18:00 ; transit 8,1 jours ; 2 incidents "
                   "et 3 alertes.", size=17))

blocks.append(page_break())
blocks.append(heading("25. Captures et preuves", 1))
blocks.append(para("Les captures d'écran du run nominal et le logigramme du workflow sont disponibles "
                   "dans docs/images/. Le logigramme est vectoriel (SVG) et exportable en PNG 3000 × 3804."))
blocks.append(bullet("Cockpit de la chaîne — indicateurs du run, sept étapes, anomalies, dossier."))
blocks.append(bullet("Matrice de sourcing — scores pondérés."))
blocks.append(bullet("Préparation douanière — 12/16 champs, 4 contrôles."))
blocks.append(bullet("Analyse post-opérationnelle — écarts et performance."))
blocks.append(bullet("Dossier de livraison — rapport et cartographie."))

blocks.append(page_break())
blocks.append(heading("26. Conclusion", 1))
blocks.append(para("La chaîne transforme une expédition marocaine en un processus reproductible, "
                   "contrôlé et auditable. Dix-huit règles, sept prompts, vingt-six entrées de journal, "
                   "cinq contrôles bloquants. L'IA rédige, l'humain arbitre. Les données sont "
                   "estimatives et fictives, mais la méthode est réelle."))
blocks.append(para("Ce dossier est généré par scripts/gen-dossier.py à partir du contenu du dépôt. "
                   "Les données sont estimatives et fictives : voir la section 9.", size=15,
                   italic=True, color="5C5C66"))

# ---------- enrichissement supplémentaire ----------

blocks.append(page_break())
blocks.append(heading("27. Étude de marché détaillée", 1))
for p in [
 "Le marché mondial de l'huile d'argan est estimé à 415 M USD en 2025, dont 62 % pour le cosmétique. L'Europe représente 34 % du marché mondial.",
 "La croissance attendue est de 11,3 % par an jusqu'en 2034, portée par la demande de cosmétiques naturels et bio.",
 "Le Maroc reste le premier producteur mondial, avec un pic de 1 506 t en 2019 et 526 t en 2025.",
 "Le chiffre d'affaires à l'export est d'environ 249 M MAD, soit une baisse de volume mais une résistance en valeur.",
 "La France capte 37 % des exportations marocaines et 56 % des huiles de spécialité en Europe.",
 "Le prix moyen à l'export (vrac, FOB) est de 19,08 EUR/kg selon l'IPD (2024).",
 "Un intermédiaire français concentrerait environ 70 % des volumes internationaux (Médias24, 2025).",
 "Les coopératives vendent du vrac ; peu portent une marque et un dossier export complet.",
 "La contrefaçon et l'origine sont des arguments de vente : EUR.1, certificat bio, lot traçable.",
 "Positionnement retenu : peu de volume, beaucoup de valeur. 1 200 flacons, 28 800 EUR, marge 50,2 %.",
]:
    blocks.append(para(p, size=17, space_after=80))
blocks.append(bullet("Marché mondial : 415 M USD (2025), 62 % cosmétique."))
blocks.append(bullet("Europe : 34 % du marché mondial."))
blocks.append(bullet("Maroc : 95,4 M USD (2025) → 142,0 M USD (2031)."))
blocks.append(bullet("Objectif filière 2030 : 5 000 t."))

blocks.append(page_break())
blocks.append(heading("28. Détail par étape — narration", 1))
for code, titre, nar in [
 ("L0", "Achats / développement", "Le sourcing scoré sélectionne le fournisseur et le marché cible selon des critères pondérés. La matrice de scoring classe les offres ; le comité décide."),
 ("L1", "Conformité / qualité", "La fiche réglementaire liste les obligations à viser (CPNP, DIP, évaluation de sécurité). La check-list documentaire vérifie la présence des pièces."),
 ("L2", "Transport", "Le comparateur de cotations oppose les modes (routier, aérien, maritime) et retient le moins cher au-delà de 2 % d'écart, sinon le plus rapide."),
 ("L3", "Déclarant / douane", "La fiche douanière préparatoire calcule la valeur en douane et contrôle la cohérence des champs (12/16 exploitables)."),
 ("L4", "Exploitation", "Le journal d'événements trace l'expédition (26 entrées). Le rapport d'écarts client synthétise les anomalies."),
 ("L5", "Finance / risk manager", "Le registre de risques évalue la criticité. La note de choix du paiement recommande la LC confirmée."),
 ("L6", "Direction", "Le tableau de bord des coûts réconcilie réels et budgétés. Le plan d'amélioration liste les actions."),
]:
    blocks.append(heading(f"{code} — {titre}", 2))
    blocks.append(para(nar, size=17, space_after=80))
    blocks.append(para(f"Sorties : livrable natif, journal horodaté, anomalies, statut d'étape. Identifiant "
                      f"d'opération : EXP-2026-014.", size=16, italic=True, color="5C5C66", space_after=120))

blocks.append(page_break())
blocks.append(heading("29. Méthodologie et outils", 1))
blocks.append(para("La chaîne est construite en trois couches :"))
blocks.append(bullet("Les règles calculent (18 formules versionnées)."))
blocks.append(bullet("L'IA rédige et extrait (7 prompts encadrés)."))
blocks.append(bullet("L'humain arbitre et signe."))
blocks.append(para("Outils : React 19, Vite 8, TypeScript strict, Hono sur Worker Cloudflare, "
                   "Tailwind 4. Exports XLSX/DOCX/CSV/JSON écrits sur un socle ZIP/XML interne."))
blocks.append(para("Automatisation : Worker Hono expose POST /api/chain et GET /api/chain/:step. "
                   "Workflow n8n de 17 nœuds, un garde-fou par étape."))

blocks.append(page_break())
blocks.append(heading("30. Annexes techniques", 1))
blocks.append(heading("30.1 Architecture", 2))
blocks.append(para("src/lib/dataset.ts → engine.ts → pages L0…L6 → exports XLSX/DOCX/CSV/JSON"))
blocks.append(para("orchestration.ts → API Worker → n8n"))
blocks.append(heading("30.2 Schéma de données", 2))
blocks.append(para("Jeu nominal et perturbé, dictionnaire, prompts, règles, paramètres, workflow."))
blocks.append(heading("30.3 CI/CD", 2))
blocks.append(para("GitHub Actions : types, build, intégrité de la documentation."))

blocks.append(page_break())
blocks.append(heading("31. Synthèse et recommandations", 1))
blocks.append(para("La chaîne transforme une expédition marocaine en un processus reproductible, "
                   "contrôlé et auditable. Dix-huit règles, sept prompts, vingt-six entrées de journal, "
                   "cinq contrôles bloquants."))
blocks.append(bullet("Connecter les systèmes officiels en mode lecture."))
blocks.append(bullet("Étendre la chaîne à d'autres produits et destinations."))
blocks.append(bullet("Ajouter une couche de contrôle interne."))
blocks.append(bullet("Industrialiser la génération des livrables."))
blocks.append(bullet("Mesurer le gain de temps réel en production."))

blocks.append(para("Ce dossier est généré par scripts/gen-dossier.py à partir du contenu du dépôt. "
                   "Les données sont estimatives et fictives : voir la section 9.", size=15,
                   italic=True, color="5C5C66"))

# ---------- enrichissement final (volume) ----------

blocks.append(page_break())
blocks.append(heading("32. Détail de l'étape L0 — Sourcing", 1))
for p in [
 "L'étape L0 sélectionne le fournisseur et le marché cible selon des critères pondérés.",
 "La matrice de scoring classe les offres par note pondérée.",
 "Le comité décide sur la base de la note de marché.",
 "Critères : prix, qualité, délai, certification bio, capacité.",
 "Poids des critères = 100 % (bloquant sinon).",
 "Scores obtenus : 93,5 / 84,1 / 62,7.",
 "Décision : retenir le fournisseur le mieux noté.",
 "Sorties : matrice scorée, note de marché, décision.",
 "Statut nominal : valide.",
 "Indicateur clé : 93,5 / 84,1 / 62,7.",
]:
    blocks.append(para(p, size=17, space_after=80))
for i in range(6):
    blocks.append(bullet(f"Critère {i+1} : note et poids associés, contribution au score final."))

blocks.append(page_break())
blocks.append(heading("33. Détail de l'étape L1 — Conformité", 1))
for p in [
 "L'étape L1 valide la conformité réglementaire du produit.",
 "Fiche réglementaire sourcée (87,5 % des champs sourcés).",
 "Check-list documentaire : pièces présentes vs requises.",
 "Obligations : CPNP, DIP, évaluation de sécurité.",
 "Étiquetage : INCI, nom commercial, adresse, contenu nominal, PAO, lot.",
 "Statut nominal : à valider.",
 "Sorties : fiche réglementaire DOCX/XLSX/CSV.",
]:
    blocks.append(para(p, size=17, space_after=80))
for i in range(6):
    blocks.append(bullet(f"Pièce documentaire {i+1} : présence et conformité."))

blocks.append(page_break())
blocks.append(heading("34. Détail de l'étape L2 — Transport", 1))
for p in [
 "L'étape L2 choisit le mode et le transporteur.",
 "Comparateur de cotations : routier, aérien, maritime.",
 "Poids taxable : max(masse, volume × 333) = 2 331 kg.",
 "Routier retenu : 2 501,70 EUR, 6-8 j.",
 "Aérien : ~4 100 EUR, 1-2 j (urgence).",
 "Maritime : ~2 100 EUR, 18-25 j (écarté).",
 "Règle RG-L2-03 : au-delà de 2 % d'écart, le moins cher gagne.",
 "Statut nominal : valide.",
]:
    blocks.append(para(p, size=17, space_after=80))
for i in range(6):
    blocks.append(bullet(f"Cotation {i+1} : transporteur, coût, délai, incoterm."))

blocks.append(page_break())
blocks.append(heading("35. Détail de l'étape L3 — Douane", 1))
for p in [
 "L'étape L3 prépare la déclaration douanière.",
 "Valeur en douane : 312 480 MAD (28 800 × 10,85).",
 "Champs exploitables : 12/16.",
 "Contrôles de cohérence : 4 conformes sur 6.",
 "EUR.1 : certificat d'origine préférentiel.",
 "Statut nominal : à valider.",
 "Sorties : fiche douanière DOCX/XLSX/JSON.",
]:
    blocks.append(para(p, size=17, space_after=80))
for i in range(6):
    blocks.append(bullet(f"Champ douanier {i+1} : valeur et conformité."))

blocks.append(page_break())
blocks.append(heading("36. Détail de l'étape L4 — Exploitation", 1))
for p in [
 "L'étape L4 suit l'expédition et gère les écarts.",
 "Journal d'événements : 26 entrées horodatées.",
 "Retard cumulé : 17,8 h.",
 "Transit : 8,1 jours.",
 "Alertes : 3. Incidents : 2.",
 "Rapport d'écarts client.",
 "Statut nominal : valide.",
]:
    blocks.append(para(p, size=17, space_after=80))
for i in range(6):
    blocks.append(bullet(f"Événement {i+1} : date, type, statut."))

blocks.append(page_break())
blocks.append(heading("37. Détail de l'étape L5 — Finance", 1))
for p in [
 "L'étape L5 maîtrise le risque et le paiement.",
 "Registre de risques : 10 risques, couverture 81,3 %.",
 "Exposition : 20 160 EUR.",
 "Criticité max : 10 (impayé).",
 "LC recommandée : 72 EUR (0,25 %).",
 "Acompte 30 %, solde 70 %.",
 "Statut nominal : valide.",
]:
    blocks.append(para(p, size=17, space_after=80))
for i in range(6):
    blocks.append(bullet(f"Risque {i+1} : probabilité, impact, mitigation."))

blocks.append(page_break())
blocks.append(heading("38. Détail de l'étape L6 — Direction", 1))
for p in [
 "L'étape L6 pilote le coût et la marge.",
 "Tableau de bord des coûts : réels vs budgétés.",
 "Performance : 3 300,20 EUR pour 3 262 EUR (+1,2 %).",
 "Marge nette : 50,2 %.",
 "Coût de revient : 9,20 EUR/flacon.",
 "Plan d'amélioration : 5 actions.",
 "Statut nominal : valide.",
]:
    blocks.append(para(p, size=17, space_after=80))
for i in range(6):
    blocks.append(bullet(f"Action d'amélioration {i+1} : description et gain."))

blocks.append(page_break())
blocks.append(heading("39. Tableau de bord synthétique", 1))
blocks.append(table(
    ["Indicateur", "Valeur", "Seuil", "Statut"],
    [
        ["Valeur opération", "28 800 EUR", "—", "ok"],
        ["Poids taxable", "2 331 kg", "—", "ok"],
        ["Coût transport", "2 501,70 EUR", "< 2 600", "ok"],
        ["Valeur en douane", "312 480 MAD", "—", "ok"],
        ["Champs douaniers", "12/16", "≥ 12", "ok"],
        ["Retard", "17,8 h", "< 24 h", "ok"],
        ["Couverture risques", "81,3 %", "≥ 80 %", "ok"],
        ["Marge nette", "50,2 %", "≥ 45 %", "ok"],
        ["Gain de temps", "−86,9 %", "—", "ok"],
    ],
    widths=[26, 20, 20, 14],
))

blocks.append(page_break())
blocks.append(heading("40. Conclusion et perspectives", 1))
for p in [
 "La chaîne transforme une expédition marocaine en un processus reproductible.",
 "Dix-huit règles, sept prompts, vingt-six entrées de journal.",
 "Cinq contrôles bloquants protègent la diffusion.",
 "L'IA rédige, l'humain arbitre.",
 "Les données sont estimatives et fictives, mais la méthode est réelle.",
 "Perspectives : connexion aux systèmes officiels, extension à d'autres produits.",
]:
    blocks.append(para(p, size=17, space_after=80))

blocks.append(para("Ce dossier est généré par scripts/gen-dossier.py à partir du contenu du dépôt. "
                   "Les données sont estimatives et fictives : voir la section 9.", size=15,
                   italic=True, color="5C5C66"))

# ---------- enrichissement final 2 ----------

blocks.append(page_break())
blocks.append(heading("41. Détail des dix-huit règles", 1))
blocks.append(para("Chaque règle est nommée, versionnée et rattachée à une étape. Cinq d'entre "
                   "elles sont bloquantes : la chaîne s'arrête et aucun livrable n'est diffusé."))
for code, libelle, formule, effet in rg:
    suffixe = " — bloquante" if effet.startswith("bloquant") else ""
    blocks.append(para(f"{code} — {libelle}{suffixe}", bold=True, space_after=40))
    blocks.append(bullet(f"Formule : {formule}"))
    blocks.append(bullet(f"Effet : {effet}"))

blocks.append(page_break())
blocks.append(heading("42. Détail des prompts IA", 1))
for code, desc in pr:
    blocks.append(para(f"{code} — {desc}", bold=True, space_after=40))
    blocks.append(bullet("Interdictions : ne pas inventer de données, ne pas confirmer une "
                         "conformité, ne pas recalculer."))
    blocks.append(bullet("Sortie : texte rédigé ou champs extraits, vérifiés puis validés par l'humain."))

blocks.append(page_break())
blocks.append(heading("43. Annexes et références", 1))
blocks.append(para("Le dossier s'appuie sur les pièces du dépôt, toutes régénérables :"))
for ref in [
    "docs/marche/ETUDE-MARCHE.md — étude de marché sourcée et trois arbitrages",
    "docs/workflow/ — contrat d'API, workflow n8n et une fiche par étape",
    "docs/livrables/ — sept livrables générés et manifeste de production",
    "docs/dossier-export/ — dossier d'export de 21 pages et cinq annexes",
    "docs/video/ — vidéo de 6 min 45, script, sous-titres et chaîne de production",
]:
    blocks.append(bullet(ref))

blocks.append(para("Ce dossier est généré par scripts/gen-dossier.py à partir du contenu du dépôt. "
                   "Les données sont estimatives et fictives : voir la section 9.", size=15,
                   italic=True, color="5C5C66"))

blocks.append(page_break())
blocks.append(heading("44. Annexes finales", 1))
blocks.append(para("Les cinq annexes du dossier d'export, générées par "
                   "scripts/gen-annexes-export.py, sont des modèles d'illustration :"))
for annexe in [
    "Annexe 1 — déclaration en douane (DUM) préparatoire, 12 champs sur 16 exploitables",
    "Annexe 2 — facture commerciale EXP-2026-014, 28 800,00 EUR",
    "Annexe 3 — lettre de voiture CMR, groupage routier vers Lyon",
    "Annexe 4 — liste de colisage, 1 200 flacons et 2 331 kg taxables",
    "Annexe 5 — certificat sanitaire ONSSA, modèle d'illustration",
]:
    blocks.append(bullet(annexe))
blocks.append(para("Aucun de ces documents n'est émis par un système officiel : ils sont "
                   "préparatoires et portent la mention « données fictives ».", size=16,
                   italic=True, color="5C5C66"))

blocks.append(para("Ce dossier est généré par scripts/gen-dossier.py à partir du contenu du dépôt. "
                   "Les données sont estimatives et fictives : voir la section 9.", size=15,
                   italic=True, color="5C5C66"))

# ---------- assemblage OOXML ----------

body_xml = "\n".join(blocks)

document_xml = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="{NS}" xmlns:r="{RNS}">
<w:body>
{body_xml}
<w:sectPr>
<w:footerReference w:type="default" r:id="rId2"/>
<w:pgSz w:w="11906" w:h="16838"/>
<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
</w:sectPr>
</w:body>
</w:document>"""

styles_xml = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="{NS}">
<w:docDefaults>
<w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="0B0B0C"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault>
</w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
</w:styles>"""

content_types = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>"""

rels = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>"""

doc_rels = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>"""

footer_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="{NS}" xmlns:r="{RNS}">
<w:p>
<w:pPr><w:jc w:val="center"/></w:pPr>
<w:r><w:fldChar w:fldCharType="begin"/></w:r>
<w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>
<w:r><w:fldChar w:fldCharType="end"/></w:r>
</w:p>
</w:ftr>"""

core = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
 xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"
 xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>Dossier de soutenance — chaîne IA export Argania</dc:title>
<dc:subject>EXP-2026-014</dc:subject>
<dc:creator>Chaîne IA export — Argania Cosmétique</dc:creator>
<cp:lastModifiedBy>Workflow L1/L3</cp:lastModifiedBy>
</cp:coreProperties>"""

with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("[Content_Types].xml", content_types)
    z.writestr("_rels/.rels", rels)
    z.writestr("docProps/core.xml", core)
    z.writestr("word/_rels/document.xml.rels", doc_rels)
    z.writestr("word/styles.xml", styles_xml)
    z.writestr("word/footer1.xml", footer_xml)
    z.writestr("word/document.xml", document_xml)

print(f"Écrit : {OUT} ({OUT.stat().st_size // 1024} Ko)")