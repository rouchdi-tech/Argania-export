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



def callout(text):
    return para(text, italic=True, size=18, color="26262B", space_after=200)

# ---------- contenu ----------

blocks = []

blocks.append(para("Argania Cosmétique — Chaîne IA import-export", style=None, bold=True, size=40, space_after=40))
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
                   "aucune ressaisie, aucune divergence de valeur. Quatre contrôles bloquants arrêtent "
                   "la chaîne avant qu'un dossier incohérent ne soit diffusé : poids des critères, "
                   "quantités facture/colisage, cohérence poids, réconciliation des coûts.", size=17))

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
        ["Contrôles bloquants", "aucun systématique", "4 contrôles", "systématique"],
    ],
    widths=[30, 22, 24, 18],
))
blocks.append(bullet("18 règles versionnées (RG-L0-01 … RG-L6-02), dont 4 bloquantes."))
blocks.append(bullet("7 prompts encadrés (PR-L0 … PR-L6), avec interdictions explicites."))
blocks.append(bullet("26 entrées de journal horodatées par exécution, exportables en JSON/CSV."))
blocks.append(bullet("Vidéo narrée de 5 min 22 (15 séquences dessinées, voix féminine normalisée) "
                    "et support de 24 diapositives imprimable en PDF."))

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
        ["Vidéo narrée", "docs/video/chaine-ia-import-export.mp4", "MP4"],
        ["Sous-titres", "docs/video/sous-titres.srt", "SRT"],
        ["CI", ".github/workflows/ci.yml", "YAML"],
    ],
    widths=[40, 38, 12],
))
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
</Relationships>"""

core = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
 xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"
 xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>Dossier de soutenance — chaîne IA import-export Argania</dc:title>
<dc:subject>EXP-2026-014</dc:subject>
<dc:creator>Chaîne IA import-export — Argania Cosmétique</dc:creator>
<cp:lastModifiedBy>Workflow L1/L3</cp:lastModifiedBy>
</cp:coreProperties>"""

with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("[Content_Types].xml", content_types)
    z.writestr("_rels/.rels", rels)
    z.writestr("docProps/core.xml", core)
    z.writestr("word/_rels/document.xml.rels", doc_rels)
    z.writestr("word/styles.xml", styles_xml)
    z.writestr("word/document.xml", document_xml)

print(f"Écrit : {OUT} ({OUT.stat().st_size // 1024} Ko)")