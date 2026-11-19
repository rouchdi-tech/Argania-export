# Chaîne IA export — Argania Cosmétique

Application de démonstration qui industrialise une opération d'exportation marocaine :
sept étapes métier, sept livrables natifs, un identifiant d'opération unique, dix-huit
règles versionnées et une intelligence artificielle cantonnée à la rédaction.

[![CI](https://github.com/rouchdi-tech/Argania-export/actions/workflows/ci.yml/badge.svg)](https://github.com/rouchdi-tech/Argania-export/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![React](https://img.shields.io/badge/React-19-61dafb)
![Vite](https://img.shields.io/badge/Vite-8-646cff)
![Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020)
![Données](https://img.shields.io/badge/donn%C3%A9es-estimatives%20%C2%B7%20fictives-b45309)

![Logigramme du workflow](docs/images/logigramme-workflow.svg)

## Sommaire

- [Le cas](#le-cas)
- [Ce que fait l'application](#ce-que-fait-lapplication)
- [Les sept étapes](#les-sept-étapes)
- [Démarrage](#démarrage)
- [Architecture](#architecture)
- [Règles, données et traçabilité](#règles-données-et-traçabilité)
- [Garde-fous : le jeu perturbé](#garde-fous--le-jeu-perturbé)
- [Automatisation](#automatisation)
- [Documentation](#documentation)
- [Exports](#exports)
- [Limites et avertissement](#limites-et-avertissement)

## Le cas

**Argania Cosmétique SARL** expédie 1 200 flacons d'huile d'argan cosmétique bio à
**Botanique & Co**, à Lyon, en Incoterms® 2020 FCA Casablanca. L'ensemble de
l'application s'appuie sur cette opération unique : chaque écran, chaque calcul et
chaque livrable sont rattachés à la même référence.

| Rubrique | Valeur |
| --- | --- |
| Opération | `EXP-2026-014` |
| Exportateur | Argania Cosmétique SARL — Casablanca (Aïn Sebaâ), Maroc |
| Acheteur | Botanique & Co — Lyon, France |
| Produit | Huile d'argan cosmétique bio — flacon verre ambré 100 ml |
| Quantité | 1 200 flacons · 100 cartons · 5 palettes |
| Valeur commerciale | 28 800,00 EUR (24,00 EUR par flacon) |
| Incoterm | FCA Casablanca (Incoterms® 2020) |
| Transport | Groupage routier Casablanca → Tanger Med → Algeciras → Lyon |
| Expédition | 02/11/2026 · arrivée prévue le 09/11/2026 |

> **Données estimatives et fictives.** Aucun système officiel (PortNet, ADII, CPNP,
> ONSSA) n'est connecté, aucune déclaration n'est déposée, aucun paiement ni contrat
> d'assurance n'est exécuté. La chaîne produit des documents **préparatoires**.

## Ce que fait l'application

![Cockpit du run nominal](docs/images/01-cockpit.png)

*Cockpit du run nominal : indicateurs du run, économie de l'opération en quatre lectures (marge, transport, paiement, écarts budget),
signaux de contrôle, chaîne des sept étapes et fiche de l'étape sélectionnée.*

- **Un cockpit interactif** : indicateurs comparés au run nominal, répartition de la valeur,
  comparateur de cotations cliquable, écarts budget par ligne, signaux de contrôle, alertes
  qui ouvrent leur étape, chronologie filtrable et journal d'exécution.
- **Une page par étape (L0 à L6)** : fiche technique (utilisateur, problème, entrées,
  workflow, validation, indicateur), contrôles exécutés, tableaux de décision, journal
  horodaté et exports.
- **Un dossier de preuves** : rapport, cartographie des sept étapes, règles, prompts,
  jeux de données et journal complet, régénérables à volonté.
- **Deux jeux de données** : un run nominal et un run perturbé, calculés par le même
  moteur. Une entrée change, les sept livrables et le journal sont recalculés au même
  identifiant.

## Les sept étapes

| Étape | Métier | Livrable | Formats | Statut nominal |
| --- | --- | --- | --- | --- |
| **L0** | Achats / développement | Matrice de sélection scorée, note de marché, décision du comité | XLSX · CSV | `valide` |
| **L1** | Conformité / qualité | Fiche réglementaire sourcée, check-list documentaire | DOCX · XLSX · CSV | `à valider` |
| **L2** | Transport | Comparateur de cotations, dossier d'expédition | XLSX · CSV | `valide` |
| **L3** | Déclarant / douane | Fiche douanière préparatoire, contrôles de cohérence | DOCX · XLSX · JSON | `à valider` |
| **L4** | Exploitation | Journal d'événements, rapport d'écarts client | CSV · XLSX | `valide` |
| **L5** | Finance / risk manager | Registre de risques, note de choix du paiement | XLSX · CSV | `valide` |
| **L6** | Direction | Tableau de bord des coûts, plan d'amélioration | XLSX · CSV | `valide` |

Chaque étape reçoit le travail de la précédente sans ressaisie et peut arrêter la
chaîne si une règle n'est pas satisfaite. Les PDF s'obtiennent par impression ; L1 et
L3 disposent en plus d'un DOCX natif paginé, avec en-tête d'opération et mention
« données estimatives ».

## Démarrage

Prérequis : Node.js 20 ou supérieur (la CI utilise Node 22) et npm.

```sh
npm install
npm run dev        # http://localhost:5305
npm run typecheck  # TypeScript strict
npm run build      # dist/client + Worker
```

| Route | Contenu |
| --- | --- |
| `/` | Cockpit : indicateurs, économie de l'opération, chaîne, suivi, alertes, journal |
| `/l0` … `/l6` | Une page par étape : fiche technique, contrôles, exports |
| `/dossier` | Rapport, cartographie, règles, prompts et journal complet |

Le rail gauche bascule entre **jeu nominal** et **jeu perturbé** ; le bouton
« Relancer » rejoue la chaîne et incrémente le numéro de run.

## Architecture

```text
dataset.ts  →  engine.ts  →  pages L0…L6  →  exports XLSX / DOCX / CSV / JSON
                   │
                   └─ journal · anomalies · alertes · statuts d'étape
                   └─ orchestration.ts → API Worker → n8n
```

```text
├─ src/
│  ├─ lib/          jeu de données, moteur de règles, exports Office, orchestration
│  ├─ pages/         cockpit, sept étapes, dossier de preuves
│  ├─ components/    coquille, composants d'interface, graphiques, traçabilité
│  └─ worker/        Worker Hono : /api/health, /api/chain, /api/chain/:step
├─ docs/
│  ├─ marche/        étude de marché sourcée et arbitrages
│  ├─ presentation/  support de soutenance (HTML autonome, impression PDF)
│  ├─ demonstration/ guide de démonstration
│  ├─ workflow/      contrat d'API, n8n, une fiche par étape
│  ├─ livrables/     livrables générés (DOCX, PDF, XLSX) et manifeste
│  ├─ dossier/       dossier de soutenance Word
│  ├─ dossier-export/dossier d'export PDF et annexes (DUM, facture, CMR, colisage, ONSSA)
│  ├─ video/         vidéo explicative, sous-titres, script et chaîne de production
│  ├─ produit/       fiche produit, conditionnement, nomenclature
│  └─ images/        captures du run nominal et logigramme
├─ scripts/          génération des livrables, du dossier, du logigramme
└─ .github/          CI : types, build et intégrité de la documentation
```

Socle technique : **React 19**, **Vite 8**, **TypeScript strict**, **Tailwind CSS 4**,
**Hono** sur **Cloudflare Workers**. Aucune dépendance n'a été ajoutée pour les
exports : XLSX et DOCX sont écrits sur un socle ZIP/XML interne
([`src/lib/office.ts`](src/lib/office.ts)). La configuration de déploiement du Worker
est fournie ([`deploy.json`](deploy.json), [`wrangler.jsonc`](wrangler.jsonc)).

## Règles, données et traçabilité

Chaque exécution produit :

- **18 règles numérotées** (`RG-L0-01` … `RG-L6-02`), dont 5 bloquantes ;
- **7 prompts encadrés** (`PR-L0` … `PR-L6`), avec interdictions explicites ;
- **26 entrées de journal** horodatées, exportables en JSON/CSV ;
- **10 événements d'expédition** comparés à l'arrivée prévue.

L'IA rédige des commentaires et extrait des champs ; elle ne calcule ni ne décide. Les
calculs, les contrôles et les arbitrages sont déterministes et rejouables : même
entrée, même sortie.

| Indicateur (run nominal) | Valeur |
| --- | --- |
| Valeur de l'opération | 28 800,00 EUR (1 200 × 24,00) |
| Poids taxable retenu | 2 331 kg — max(500 kg ; 7 m³ × 333) |
| Comparateur transport | Atlas Freight 2 501,70 EUR contre 2 618,67 EUR, soit −116,97 EUR |
| Valeur en douane | 312 480 MAD (28 800 × 10,85) |
| Champs douaniers exploitables | 12 / 16 |
| Suivi | transit 8,1 jours, retard 17,8 h, 3 alertes, 2 incidents |
| Risques | couverture 81,3 %, exposition 20 160 EUR, crédit documentaire à 72 EUR |
| Performance | 3 300,20 EUR de coûts pour 3 262 EUR budgétés (+1,2 %), marge nette 50,2 % |
| Gain de temps estimé | 16 h → 2,1 h (−86,9 %) |

## Garde-fous : le jeu perturbé

Sept entrées sont dégradées, à identifiant constant. La chaîne recalcule tout et
s'arrête là où une règle l'exige : 12 anomalies, dont 2 bloquantes.

| Entrée dégradée | Réaction attendue |
| --- | --- |
| Poids des critères à 110 % | score L0 **bloqué**, aucune recommandation diffusée |
| Surcharge Atlas à 9 % | écart ramené sous le seuil → **Maghreb Logistique** retenu |
| Colisage 1 140 contre 1 200 facturés | contrôle **bloquant**, 10/16 champs, dossier non validé |
| EUR.1 absent | préférence tarifaire non invoquable, anomalie majeure |
| Doublon EVT-006 | événement ignoré, anomalie mineure |
| Réception horodatée avant l'arrivée | anomalie majeure de séquence |
| Paiement à 60 jours sans lettre de crédit | criticité « critique », couverture 75 % |

## Automatisation

Le cockpit montre la chaîne ; un orchestrateur la pilote. Le Worker expose le même
moteur que l'interface :

```sh
curl -s -X POST http://localhost:5305/api/chain \
  -H 'content-type: application/json' -d '{"scenario":"perturbe"}'
```

| Endpoint | Réponse |
| --- | --- |
| `GET /api/health` | état du service |
| `POST /api/chain` | les sept étapes et le paquet d'orchestration (statuts, indicateurs, anomalies, journal) |
| `GET /api/chain/:step?scenario=` | une étape et ses lignes de journal |

Le workflow n8n correspondant compte **17 nœuds** : un garde-fou par étape, un chemin
de blocage unique, une validation humaine et un dossier archivable
([`docs/workflow/`](docs/workflow/README.md)).

## Documentation

Tout le dossier de soutenance est rangé dans [`docs/`](docs/README.md).

| Document | Contenu |
| --- | --- |
| [`docs/marche/ETUDE-MARCHE.md`](docs/marche/ETUDE-MARCHE.md) | Étude de marché sourcée et trois arbitrages justifiés : transport, assurance, paiement |
| [`docs/presentation/index.html`](docs/presentation/index.html) | Support de soutenance, 25 diapositives A4 paysage imprimables en PDF |
| [`docs/demonstration/GUIDE-DEMONSTRATION.md`](docs/demonstration/GUIDE-DEMONSTRATION.md) | Parcours de démonstration, chiffres attendus, questions courantes |
| [`docs/workflow/`](docs/workflow/README.md) | Contrat d'API, statuts, workflow n8n et une fiche par étape |
| [`docs/livrables/`](docs/livrables/README.md) | Livrables générés depuis le moteur (Word, PDF, Excel) et manifeste de génération |
| [`docs/dossier/DOSSIER-ARGANIA.docx`](docs/dossier/DOSSIER-ARGANIA.docx) | Dossier de soutenance Word : marché, arbitrages, chaîne et preuves |
| [`docs/dossier-export/`](docs/dossier-export/README.md) | Dossier d'export de 21 pages : catalogue de valeur, chaîne documentaire, KPI et annexes (DUM, facture, CMR, colisage, certificat ONSSA) |
| [`docs/video/`](docs/video/README.md) | Vidéo explicative de 6 min 45, 19 séquences, voix neuronale, sous-titrée, et sa chaîne de production |
| [`docs/produit/README.md`](docs/produit/README.md) | Dossier produit : fiche, conditionnement, nomenclature (BOM) et visuels |

<p align="center">
  <img src="docs/produit/images/01-flacon-hero.png" alt="Flacon d'huile d'argan 100 ml" width="30%" />
  <img src="docs/produit/images/05-palette-expedition.png" alt="Palette d'expédition" width="30%" />
</p>

GitHub affiche les fichiers HTML comme du code. Pour lire le support en diapositives :

```sh
python -m http.server 8099 --directory docs
# puis http://localhost:8099/presentation/index.html
```

## Exports

| Format | Usage |
| --- | --- |
| XLSX | classeur multi-feuilles par étape, avec en-têtes d'opération |
| DOCX | L1 et L3 : document paginé, en-tête et pied de page natifs |
| CSV | séparateur `;` avec BOM, ouvrable directement dans Excel français |
| JSON | fiche structurée (douane, orchestration) |
| Markdown / PDF | synthèse lisible, impression navigateur |

## Limites et avertissement

- **Données fictives** : prix, cotations, notes, taux et coûts de l'opération sont
  estimés pour la démonstration.
- **Aucune connexion officielle** : ni PortNet, ni ADII, ni CPNP, ni ONSSA. Le dossier
  douanier est préparatoire, jamais une déclaration déposée.
- **Aucune exécution** : pas de paiement, pas de contrat d'assurance, pas de
  certification émise. Les instruments sont recommandés, pas souscrits.
- **Données de marché** : publiques et sourcées (Morocco Foodex, Import Promotion
  Desk, LesEco, Mordor) ; elles donnent des ordres de grandeur, pas une vérité
  comptable.
- **Gains de temps et taux d'erreur** : estimations déclarées, mesurées dans la
  chaîne, pas sur un système de production.

## Auteur

**Aymane Rouchdi** — Apogée 24010384 — ENCG Settat.

Projet professionnel de fin de module (2026) : rendre une opération d'exportation
marocaine reproductible, contrôlée et auditable, du sourcing au paiement.

---

<p align="center">
  <sub>Données estimatives et fictives · Projet académique · ENCG Settat · 2026</sub>
</p>
