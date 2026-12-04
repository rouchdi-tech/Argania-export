# Journal des versions — Chaîne IA export (Argania)

Toutes les versions notables du projet sont consignées ici. Le format suit
[Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le versionnage
sémantique. Le projet produit des documents **préparatoires** : aucun système
officiel (PortNet, ADII, CPNP, ONSSA) n'est connecté.

## [Unreleased]

### Ajouté

- Contrôle d’alignement des documents publiés (`scripts/check-dashboard.ts`,
  `bun run check:dashboard`, exécuté en CI) : il relit le bloc de données de
  `docs/dashboard/index.html`, aplatit le texte des 25 diapositives de
  `docs/presentation/index.html`, exécute le moteur et échoue si les 18 règles,
  les KPI des deux scénarios, les séries des graphiques, le registre des risques,
  le comparateur nominal / perturbé, un montant du support ou la décision du
  comité divergent de `src/lib/dataset.ts` et `src/lib/engine.ts`.
- Support de soutenance corrigé : la diapositive 12 attribuait à tort la
  commande pilote à Naturelle Distribution le 10/11/2026 ; elle reprend la
  décision consignée dans le jeu de données (Botanique & Co, 06/10/2026).
- Contrôles bloquants alignés sur le moteur : le benchmark BM6 et la
  diapositive 25 annonçaient 4 contrôles alors que `RULES` en compte 5. Le
  contrôle compare désormais le benchmark et chaque mention du support
  (diapositives 01, 08, 10, 21, 25) au nombre de règles bloquantes.
- Tableau de bord corrigé : la chaîne perturbée affichait « L3 : 2 contrôles
  bloquants » alors qu’un seul contrôle L3 est bloquant dans le run (CH1,
  `RG-L3-01`) ; le nombre de règles bloquantes de l’étape (3) reste affiché à
  part. Le contrôle compare le badge aux contrôles bloquants du moteur.
- Comptes de règles du tableau de bord dérivés de `RULES` : navigation, titre
  de section, note, note de chaîne et légende du tableau ne sont plus écrits en
  dur (« 18 règles », « cinq règles »). Le contrôle vérifie que ces textes
  suivent une règle ajoutée ou rendue bloquante.
- Compte d’étapes de la chaîne dérivé de `CHAIN` : le titre « sept étapes —
  L0 à L6 » et la note « Les deux jeux » sont calculés, et le contrôle échoue
  sur tout compte figé restant dans les textes du tableau de bord.
- Supports : un balayage confronte chaque compte de règles, d’étapes, de
  contrôles, de diapositives et de prompts du support de soutenance aux valeurs
  du moteur (`RULES`, `PROMPTS`, étapes) et au nombre réel de diapositives.
  « Les deux diapositives suivantes » devient « les diapositives suivantes »,
  seul compte de diapositives qui ne pouvait pas être dérivé.
- Diapositive 13 : la carte « Garde-fou L3 » annonçait « 4 contrôles » (le nombre
  de contrôles *conformes* du run nominal) et omettait l’incoterm, l’origine et
  l’espèce. Elle affiche les 6 contrôles de cohérence du moteur, comme
  `scripts/livrables/docs.ts`, avec le contrôle correspondant.
- Supports, hors périmètre déjà couvert : les comptes de nœuds n8n du support
  sont confrontés au workflow publié (`docs/workflow/n8n/…json` : 17 nœuds,
  2 nœuds SMTP, 2 réponses HTTP, un garde-fou par étape) ; la durée de
  production manuelle (16 h) et la fenêtre de 8 jours sont dérivées du moteur.
  Les durées de la vidéo (7 min 36) et du guide (6 minutes) sont lues dans
  `docs/video/durees.json` et dans la section « Parcours de démonstration » du
  guide, plus dans le moteur.
- Documentation publiée : les comptes cités dans `docs/README.md`,
  `docs/conformite/README.md`, `docs/conformite/PARCOURS-JURY.md`,
  `docs/demonstration/GUIDE-DEMONSTRATION.md` et `docs/video/README.md` sont
  confrontés à `RULES`, `PROMPTS`, au journal du run, au workflow n8n, au
  support, aux 13 livrables métier et aux 20 séquences vidéo. L’en-tête du
  contrôle et le README docs décrivent ce périmètre ; `check-claims.py` ne
  vérifie plus le nombre de garde-fous (adossé aux étapes du moteur par
  `check:dashboard`) et garde le total de 17 nœuds, sans autre invariant.
- Dépendances : `ws` est forcé à 8.23.1 (`overrides`) pour corriger
  GHSA-37g9-w4hg-h9qr, qui faisait échouer `bun audit` en CI via
  `@cloudflare/vite-plugin` et `wrangler > miniflare`.
- Dépendances : `wrangler` 4.171.0 et `@cloudflare/vite-plugin` 1.72.1 tirent
  nativement `ws` 8.23.1 ; l’override est retiré et le lockfile ne contient
  plus qu’une version de `ws`.
- Documentation : le balayage des comptes couvre aussi `docs/workflow/`
  (README, guides n8n, fiche L6), `docs/livrables/README.md` et
  `docs/dossier-export/README.md`, avec leurs sous-ensembles de nœuds (SMTP,
  Code, un par étape) et la chaîne documentaire en 11 étapes du dossier.
- Dossier d’export : `check-claims` compte les pages du PDF et confronte le
  résultat au README (21 pages) et à la constante `PAGES` du générateur, qui
  alimente désormais son pied de page.
- Tableau de bord enrichi ([`docs/dashboard/index.html`](docs/dashboard/index.html)) :
  décomposition du chiffre d’affaires (achat, logistique, marge nette),
  comparateur nominal / perturbé, chaîne des sept étapes L0–L6 avec leurs règles
  et les deux garde-fous déclenchés en scénario perturbé, registre filtrable des
  18 règles versionnées, navigation par sections et encart méthode, hypothèses et
  limites. Les montants sont repris du moteur : la page n’en recalcule aucun.
- Bibliothèque de documents publiée avec le tableau de bord
  ([`docs/documents/index.html`](docs/documents/index.html)) : les fichiers du
  dépôt classés en sept rubriques — dossier et documentation, pièces d’export et
  douane (DUM, facture, CMR, liste de colisage, certificat ONSSA), livrables
  générés, workflow et automatisation, produit, pilotage et démonstration,
  repères visuels — chacun consultable ou téléchargeable. `deploy.sh` copie les
  documents sous `/documents/fichiers/`, sert les captures en PNG 256 couleurs
  (aucun écart perceptible, originaux intacts dans le dépôt) et vérifie que la
  page et le staging concordent, ainsi que le plafond de 10 Mio du site.
- Toutes les pièces du dépôt sont désormais publiées avec la bibliothèque :
  `optimize-web.py` en produit des copies web allégées (dossier 3,7 Mo → 0,93,
  rapport 0,50 → 0,21, Word 0,58 → 0,19, preuves des journaux 2,2 → 1,21,
  étude de marché 0,32 → 0,29 par réduction des polices, visuels 1,17 → 0,14
  chacun), les captures d’interface étant servies en PNG 256 couleurs
  (2,64 → 1,03 Mo). Le site tient à 9,74 Mo sous le plafond de 10 Mio et les
  originaux restent intacts dans le dépôt. Le texte des PDF demeure vectoriel.
- Vidéo web réencodée en 1280 × 720 (`chaine-ia-export-v3.mp4`, 2,9 Mo au lieu
  de 7,8) pour laisser la place à la bibliothèque sous le plafond d’upload du
  site ; le nouveau nom de fichier contourne le cache immuable des navigateurs.
- Dossier de conformité [`docs/conformite/README.md`](docs/conformite/README.md) :
  correspondance entre les sept étapes, les neuf pièces du cahier des charges et
  les fichiers du dépôt, avec les écarts assumés.
- Fichiers communautaires GitHub : licence MIT, guide de contribution, politique
  de sécurité, citation académique et modèles d’issue et de pull request.
- Inventaire des livrables complété avec la vidéo de démonstration (pièce n° 8) :
  huit pièces générées (n° 1–7 et 9), la vidéo restant hors de `docs/livrables/`.
- Feuillet [`docs/conformite/PARCOURS-JURY.md`](docs/conformite/PARCOURS-JURY.md) :
  une page à imprimer pour la soutenance.
- Contrôles de cohérence exécutables en local et en CI :
  [`scripts/check-docs.py`](scripts/check-docs.py) (liens de toute la documentation),
  [`scripts/check-metadata.py`](scripts/check-metadata.py) (YAML, formulaires d'issue,
  `CITATION.cff`) et [`scripts/check-claims.py`](scripts/check-claims.py) (manifeste,
  nombre de livrables, nœuds du workflow).
- Contrôle des totaux annoncés : [`scripts/check-chiffres.py`](scripts/check-chiffres.py)
  relit `operation.json`, la fiche douanière L3, `durees.json`, les tailles réelles
  des deux MP4 et `calculs.py`, puis compare chaque occurrence dans les Markdown et
  HTML suivis à sa source, ancres de contexte à l'appui. Les deux jeux viennent
  des goldens du moteur (`tests/golden/orchestration-*.json`), donc aucune valeur
  de KPI n'est écrite en dur dans le contrôle.
- Régénération des livrables vérifiable : [`scripts/check-livrables.mjs`](scripts/check-livrables.mjs)
  régénère `docs/livrables/`, compare octet par octet (fins de ligne normalisées),
  refait une seconde passe, valide les formats (PDF, DOCX, XLSX, JSON, CSV) et le
  manifeste, puis échoue en nommant les fichiers divergents. Exécuté par
  `bun run check:livrables` et par le job `regeneration` de la CI.
- Contrôle d'impression du support :
  [`scripts/check-presentation-print.py`](scripts/check-presentation-print.py)
  rend `docs/presentation/index.html` en PDF par Chrome headless puis mesure
  chaque page — format 297 × 185,6 mm, une page par diapositive, numéro présent
  sur la bonne page, aucun texte, image ou tracé hors de la feuille, filet de
  pied de page présent, et moins de 30 mm de vide avant ce filet. Sans Chrome ni
  PyMuPDF, le contrôle se déclare ignoré au lieu d'échouer. L'option
  `--pdf CHEMIN` mesure un PDF déjà rendu (PDF de travail, export de la
  production) au lieu de rendre la page source, et `--detail` affiche le vide
  mesuré page par page. Exécuté par
  `bun run check:impression` et par le job `documentation` de la CI.
- Support de soutenance publié avec le tableau de bord sur le site Freebuff :
  [`livrables/build/sites/deploy.sh`](livrables/build/sites/deploy.sh) embarque
  `docs/presentation/index.html` et les cinq images qu'il affiche, vérifiés avant
  déploiement ; le deck est servi à
  <https://argania-export-dashboard-y7d9px.freebuff.site/presentation/index.html>.
- CodeQL, Dependabot et `bun audit` en CI ; `CODEOWNERS` et configuration des modèles
  d'issue (formulaires seuls, contacts sécurité et discussions).
- Résumé anglais en tête du README.
- Schémas de validation versionnés dans [`scripts/schemas/`](scripts/schemas/README.md) :
  `check-metadata.py` ne dépend plus d'un accès réseau.
- Démonstrateurs autonomes [`adil-decision/`](adil-decision/README.md) et
  [`exportflow/`](exportflow/README.md) versionnés avec leurs tests, exécutés par
  `bun run test:demos` en local et en CI ; `package.json` et `bun.lock` sont
  désormais commités.

### Corrigé

- Liens du support de soutenance dans `README.md` et `docs/README.md` : GitHub Pages
  n'étant pas disponible pour un dépôt privé sur le plan actuel, ses URL
  `rouchdi-tech.github.io` répondaient 404. Elles pointent désormais sur le site
  publié, la commande de service local restant pour le développement.
- Durée et nombre de séquences de la vidéo dans le `README.md` racine : 7 min 36 et
  20 séquences, au lieu de 6 min 45 et 19.
- `cout_fret_maghreb_eur` de `operation.json` ramené à 2 618,67 EUR : 2331 était le
  poids taxable, et l'écart annoncé (−116,97 EUR) suppose 2 618,67.

### Modifié

- Support de soutenance : la page d’impression prend le ratio du dessin
  (297 × 185,6 mm, 16:10) au lieu de l’A4 paysage, qui laissait une bande
  blanche de 30 à 40 % sous chaque diapositive. La mise en page est composée à
  1/1,14 puis remontée par `zoom`, ce qui grossit texte et blocs sans déformer
  les ratios : le vide de bas de page passe de 76–100 mm à moins de 20 mm sur
  21 diapositives (maximum 41 mm sur la page de code). Couverture et
  diapositive 22, déjà pleines au format du dessin, sont exclues de
  l’agrandissement ; captures et logigramme sont plafonnés en hauteur pour ne
  jamais déborder. Impression papier : « ajuster à la page ».
- Support de soutenance, bandes blanches à l'impression : les diapositives qui
  se terminent par des cartes, un tableau ou un cadre déclarent ce bloc `fill`.
  Il prend la hauteur laissée libre — cartes étirées, lignes de tableau
  réparties, capture centrée, puces réparties sur la colonne, note recollée à sa
  carte — et s'arrête à 10 px du pied de page. Douze diapositives portent la
  classe — sommaire (2), cas fil rouge (4), architecture (9), sept étapes (10),
  sourcing (12), L2/L4 (14), L5/L6 (15), traçabilité (20), dépôt (22), limites
  (23), feuille de route (24), conclusion (25) — et le contrat d'API (19) étire
  de même son panneau de code et sa table. Le vide maximal avant le pied passe
  de 41 à 9 mm, la moyenne de 11 à 4 mm, pour un plafond de 30 mm : le contrôle
  d'impression garde 21 mm de marge sur les polices d'une autre machine.
- Contrôle d'impression, polices d'une autre machine : les diapositives 8
  (réponse hybride) et 16 (jeu perturbé), les plus chargées du support, sont
  composées à 1/1,12 et 1/1,10 au lieu de 1/1,14 (classes `dense` et `denser`).
  Avec les polices de l'intégration continue, plus larges que celles du poste,
  leur pied de page passait sous la feuille : le contrôle échouait sur ces deux
  pages depuis sa mise en place. Le cadre de composition s'élargit d'autant et
  le texte tient sur moins de lignes. Vérifié avec une police large
  (Verdana/DejaVu) : vide maximal 7 mm, plus aucune page sans pied de page.
- Mise en page à l’impression du support de soutenance : les quatre captures
  (diapositives 12, 13, 15 et 22) remplissent désormais leur cadre — le cadre se
  règle sur l’image et la légende reste collée dessous, au lieu de garder la
  hauteur fixe de l’écran qui laissait un vide sous la légende. Dans le PDF
  exporté, les captures passent de 23–64 mm de large à 67–150 mm (305 à 678 dpi)
  et la capture de douane, pleine largeur, est bridée à 54 % pour que la légende
  reste au-dessus du pied de page. La diapositive 18 n’est pas touchée.
- Support de soutenance : le logigramme de la diapositive 18 est servi en SVG
  (`docs/images/logigramme-workflow.svg`) au lieu du rendu PNG 3000 × 3804, pour
  rester net à tout zoom ; géométrie et légende de la diapositive inchangées.
- Documentation alignée sur bun, seul gestionnaire de paquets : README, guide de
  démonstration, contribution, modèle de pull request, dossier de conformité,
  parcours jury, workflow n8n, démonstrateurs et index des livrables (y compris
  les générateurs `scripts/livrables/`) ne citent plus npm.
- CI alignée sur le seul verrou commité (`bun.lock`) : `bun install --frozen-lockfile`
  remplace `npm install`, avec matrice Node 22/24, seuils de couverture (90 % lignes,
  80 % branches, 90 % fonctions) et job de régénération des livrables.
- Paquet renommé `argania-export` (au lieu de `creative-agency`) dans
  `package.json`, `bun.lock` et `wrangler.jsonc` ; la sortie du Worker devient
  `dist/argania_export/index.js`, reprise dans le `Dockerfile`, `deploy.json` et
  le [guide de démonstration](docs/demonstration/GUIDE-DEMONSTRATION.md).
- Job de régénération rendu vérifiable : la génération est ancrée sur un horodatage
  fixe ([`scripts/livrables/clock.ts`](scripts/livrables/clock.ts), surchargeable par
  `ARGANIA_RUN_AT` ou `SOURCE_DATE_EPOCH`), donc `runChain` reçoit une date de run
  imposée et les propriétés Office sont datées pareil ; la CI compare ensuite le
  dossier régénéré au dépôt avec `git diff --exit-code`.
- Le générateur `scripts/livrables/entry.ts` produit désormais l'index des livrables
  avec la formulation « neuf pièces » (huit générées, vidéo à part), pour que la
  régénération ne réécrive pas la documentation dans l'ancienne formulation.

## [1.0.0] — 2026-11-20

Première version complète : une opération d'exportation, sept étapes, sept
livrables natifs, un moteur déterministe et une API pour les orchestrateurs.

### Ajouté

- Chaîne d'export L0–L6 : sourcing, conformité, transport, douane, suivi,
  paiement et analyse post-opérationnelle, sur un jeu de données unique
  (`EXP-2026-014`).
- Moteur de règles déterministe : dix-huit règles versionnées dont cinq
  bloquantes, sept prompts bornés (l'IA rédige, extrait et classe ; elle ne
  calcule ni ne décide).
- Cockpit React 19 / Vite 8 : économie de l'opération, chaîne de traitement
  cliquable, suivi d'expédition, alertes filtrables, journal d'exécution,
  comparaison nominal / perturbé.
- Exports natifs XLSX, DOCX, CSV, JSON et impression PDF, générés côté
  navigateur par des écrivains OOXML internes (aucune dépendance).
- Worker Cloudflare (Hono) : `GET /api/health`, `POST /api/chain`,
  `GET /api/chain/:step`, avec le même moteur que l'interface.
- Paquet d'orchestration partagé (identifiant de run, statuts, indicateurs,
  anomalies, alertes, journal) et schémas de contrat avec validateurs runtime
  dans `src/lib/contract.ts`.
- Identifiants de requête (`requestId` et en-tête `X-Request-Id`) sur toutes
  les réponses de l'API.
- Workflow n8n importable à sept garde-fous, ses jeux de données et sa
  documentation d'import.
- Livrables documentaires : rapport professionnel, cartographie des sept étapes,
  fiches techniques, jeux de données d'entrée, prompts et règles, journaux
  nominal et perturbé, comparatif manuel/automatisé, dossier d'export, dossier
  Word, présentation et vidéo explicative.
- Helpers d'état d'interface purs dans `src/lib/uiState.ts` : `severityTone`,
  `statusLabel`, `PillTone` et `classifyUiState` (chargement, erreur, vide, prêt).
- `tests/ui-resilience.test.ts` : états vide et erreur, validateurs de contrat,
  identifiants de requête, corps de requête vide.

### Modifié

- README restructuré en quatorze sections : sommaire, diagrammes Mermaid,
  catalogues de règles, tableau de preuves et arborescence du dépôt.
- Livrables régénérés : la capture du cockpit figure en page 6 du rapport PDF
  et dans le DOCX.
- Logigramme d'une page généré depuis le SVG par `scripts/gen-logigramme.py`
  (SVG, PNG et PDF).
- Workflow CI : contrôle des types, tests unitaires, build et intégrité de la
  documentation.
- `src/components/ui.tsx` réexporte les helpers extraits au lieu de les définir.
- Le cockpit s'appuie sur `classifyUiState` pour l'état vide de la chronologie.

### Corrigé

- Comptage des pièces aligné sur les huit fichiers numérotés effectivement générés (n° 1–7 et 9).
- Référence de preuve restaurée dans le tableau du README.

### Sécurité

- Jeton `ARGANIA_TOKEN` obligatoire dès que le Worker tourne en production.
- CORS limité aux origines déclarées dans `ALLOWED_ORIGINS`.
- Corps JSON et valeurs de scénario validés avant exécution du moteur.

### Tests

- `tests/engine.test.ts` : valeurs canoniques du run nominal et garde-fous du
  run perturbé.
- `tests/orchestration.test.ts` : contrat du paquet à sept étapes.
- `tests/worker-api.test.ts` : santé, CORS, jeton, requêtes malformées.
- `tests/golden.test.ts` : snapshots stables des charges nominale et perturbée.
- `tests/ui-resilience.test.ts` : états vide, erreur et chargement, validateurs
  de contrat et corps de requête vide.
