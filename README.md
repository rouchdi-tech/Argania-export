# Chaîne IA export — Argania Cosmétique

Une opération d'exportation marocaine, **sept étapes métier**, **sept livrables natifs**,
**dix-huit règles versionnées** et une **IA cantonnée à la rédaction**. Chaque écran,
chaque calcul et chaque document sont rattachés à la même opération : `EXP-2026-014`.

[![CI](https://github.com/rouchdi-tech/Argania-export/actions/workflows/ci.yml/badge.svg)](https://github.com/rouchdi-tech/Argania-export/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![React](https://img.shields.io/badge/React-19-61dafb)
![Vite](https://img.shields.io/badge/Vite-8-646cff)
![Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020)
![Règles](https://img.shields.io/badge/r%C3%A8gles-18%20%C2%B7%205%20bloquantes-5b14f5)
![Données](https://img.shields.io/badge/donn%C3%A9es-estimatives%20%C2%B7%20fictives-b45309)
![Licence](https://img.shields.io/badge/licence-MIT-22c55e)

> **Le principe.** Les calculs, contrôles et arbitrages sont déterministes et rejouables.
> L'IA rédige, extrait et classe — elle ne calcule ni ne décide. L'humain valide.
> Aucun système officiel n'est connecté : la chaîne produit des documents préparatoires.

## Overview (EN)

Deterministic import-export automation for a fictional Moroccan shipment (Argania Cosmétique,
`EXP-2026-014`: 1,200 argan-oil bottles, FCA Casablanca → Lyon). Seven business steps (L0–L6)
produce seven native deliverables under one operation ID, backed by 18 versioned rules
(5 blocking), 7 bounded AI prompts and a 26-entry execution log. The AI drafts and extracts;
calculations, checks and decisions stay deterministic and replayable. No official system
(PortNet, ADII, CPNP, ONSSA) is connected, so every document is preparatory. The nine-piece
compliance map is in [`docs/conformite/README.md`](docs/conformite/README.md).

## Sommaire

1. [Le cas en 60 secondes](#1-le-cas-en-60-secondes)
2. [Ce que fait l'application](#2-ce-que-fait-lapplication)
3. [Parcours de lecture](#3-parcours-de-lecture)
4. [Les sept étapes](#4-les-sept-étapes)
5. [Démarrage](#5-démarrage)
6. [Architecture](#6-architecture)
7. [Règles, IA et traçabilité](#7-règles-ia-et-traçabilité)
8. [Résultats du run nominal](#8-résultats-du-run-nominal)
9. [Garde-fous : le jeu perturbé](#9-garde-fous--le-jeu-perturbé)
10. [Automatisation](#10-automatisation)
11. [Documentation](#11-documentation)
12. [Reproduire les preuves](#12-reproduire-les-preuves)
13. [Limites et avertissement](#13-limites-et-avertissement)
14. [Auteur](#14-auteur)

## 1. Le cas en 60 secondes

**Argania Cosmétique SARL** expédie 1 200 flacons d'huile d'argan cosmétique bio à
**Botanique & Co**, à Lyon, en Incoterms® 2020 FCA Casablanca. Sept métiers
interviennent, chacun produisant son document dans un fichier différent. Le dossier
final est assemblé la veille du départ, sous contrainte de délai.

| Le problème | La réponse | La preuve |
| --- | --- | --- |
| Sept fichiers, sept formats, une seule personne pour tout recoller | Une chaîne unique : même jeu de données, même moteur, même identifiant d'opération | Sept livrables natifs régénérés en une commande, journal de 26 entrées |
| Des calculs refaits à la main, invérifiables | 18 règles numérotées et versionnées, dont 5 bloquantes | Chaque ligne du journal cite sa règle, chaque anomalie son identifiant |
| Une IA qui pourrait inventer un chiffre | Sept prompts à périmètre fermé, calculs hors modèle | Le modèle commente des montants fournis, jamais recalculés |

| 7 → 7 | 18 règles · 5 bloquantes | 16 h → 2,1 h |
| :---: | :---: | :---: |
| Sept étapes, sept livrables natifs | Contrôles déterministes et traçables | Production documentaire, **−86,9 %** |

| Rubrique | Valeur |
| --- | --- |
| Opération | `EXP-2026-014` — exportation · FCA Casablanca (Aïn Sebaâ) |
| Exportateur | Argania Cosmétique SARL — Casablanca, Maroc |
| Acheteur | Botanique & Co — Lyon, France |
| Produit | Huile d'argan cosmétique bio — flacon verre ambré 100 ml |
| Quantité | 1 200 flacons · 100 cartons · 5 palettes · 500 kg brut |
| Valeur commerciale | 28 800,00 EUR (24,00 EUR par flacon) |
| Transport | Groupage routier Casablanca → Tanger Med → Algeciras → Lyon |
| Expédition | 02/11/2026 · arrivée prévue le 09/11/2026 |

> **Données estimatives et fictives.** Aucun système officiel (PortNet, ADII, CPNP,
> ONSSA) n'est connecté, aucune déclaration n'est déposée, aucun paiement ni contrat
> d'assurance n'est exécuté. La chaîne produit des documents **préparatoires**.

## 2. Ce que fait l'application

![Cockpit du run nominal](docs/images/01-cockpit.png)

*Cockpit du run nominal : indicateurs comparés au run nominal, économie de l'opération
en quatre lectures (marge, transport, paiement, écarts budget), signaux de contrôle,
alertes qui ouvrent leur étape et chaîne des sept étapes.*

- **Un cockpit interactif** : KPI avec écart au nominal, répartition de la valeur,
  comparateur de cotations, écarts budget par ligne, alertes cliquables, chronologie
  filtrable et journal d'exécution.
- **Une page par étape (L0 à L6)** : fiche technique (utilisateur, problème, entrées,
  workflow, validation, indicateur), contrôles exécutés, tableaux de décision et exports.
- **Un dossier de preuves** : rapport, cartographie, règles, prompts, jeux de données et
  journal complet, régénérables à volonté.
- **Deux jeux de données** : nominal et perturbé, calculés par le même moteur. Une entrée
  change, les sept livrables et le journal sont recalculés sous le même identifiant.
- **Un tableau de bord autonome** : [`docs/dashboard/index.html`](docs/dashboard/index.html),
  sans build, aligné sur les chiffres du moteur.

## 3. Parcours de lecture

| Profil | Parcours conseillé | Durée |
| --- | --- | --- |
| **Jury / soutenance** | Ce README → cockpit → [guide de démonstration](docs/demonstration/GUIDE-DEMONSTRATION.md) → [support 25 diapositives](docs/presentation/index.html) | 15 min |
| **Développeur** | [Démarrage](#5-démarrage) → [architecture](#6-architecture) → `src/lib/engine.ts` → `src/worker/` | 10 min |
| **Opération export** | [Sept étapes](#4-les-sept-étapes) → [workflow](docs/workflow/README.md) → [livrables](docs/livrables/README.md) | 12 min |
| **Direction** | [Résultats](#8-résultats-du-run-nominal) → [garde-fous](#9-garde-fous--le-jeu-perturbé) → [limites](#13-limites-et-avertissement) | 5 min |

## 4. Les sept étapes

```mermaid
flowchart LR
  L0["L0 · Sourcing"] --> L1["L1 · Conformité"] --> L2["L2 · Transport"]
  L2 --> L3["L3 · Douane"] --> L4["L4 · Suivi"] --> L5["L5 · Financement"]
  L5 --> L6["L6 · Performance"]
```

Chaque étape reçoit le travail de la précédente sans ressaisie. Cinq règles peuvent
arrêter la chaîne et empêcher la diffusion d'un dossier incohérent.

| Étape | Métier | Livrable | Formats | Statut nominal |
| --- | --- | --- | --- | --- |
| **L0** | Achats / développement | Matrice de sélection scorée, note de marché, décision du comité | XLSX · CSV | `valide` |
| **L1** | Conformité / qualité | Fiche réglementaire sourcée, check-list documentaire | DOCX · XLSX · CSV | `à valider` |
| **L2** | Transport | Comparateur de cotations, dossier d'expédition | XLSX · CSV | `valide` |
| **L3** | Déclarant / douane | Fiche douanière préparatoire, contrôles de cohérence | DOCX · XLSX · JSON | `à valider` |
| **L4** | Exploitation | Journal d'événements, rapport d'écarts client | CSV · XLSX | `valide` |
| **L5** | Finance / risk manager | Registre de risques, note de choix du paiement | XLSX · CSV | `valide` |
| **L6** | Direction | Tableau de bord des coûts, plan d'amélioration | XLSX · CSV | `valide` |

## 5. Démarrage

Prérequis : Node.js 20 ou supérieur (la CI utilise Node 22) et bun — seul gestionnaire
de paquets du dépôt, comme en CI et dans le `Dockerfile`.

```sh
bun install
bun run dev        # http://localhost:5305
bun run typecheck  # TypeScript strict
bun run build      # dist/client + Worker Cloudflare (dist/argania_export/index.js)
```

| Route | Contenu |
| --- | --- |
| `/` | Cockpit : KPI, économie de l'opération, chaîne, suivi, alertes, journal |
| `/l0` … `/l6` | Une page par étape : fiche technique, contrôles, exports |
| `/dossier` | Rapport, cartographie, règles, prompts et journal complet |

Le rail gauche bascule entre **jeu nominal** et **jeu perturbé** ; « Relancer » rejoue
la chaîne et incrémente le numéro de run. Les deux scénarios passent par le même code.

## 6. Architecture

```mermaid
flowchart TB
  subgraph coeur["Cœur déterministe — même entrée, même sortie"]
    D["dataset.ts · opération, jeux, 18 règles, 7 prompts"] --> E["engine.ts · calculs, contrôles, anomalies, journal"]
    E --> S["Sept étapes L0 → L6"]
    E --> X["Exports XLSX · DOCX · CSV · JSON"]
  end
  subgraph bornee["IA bornée"]
    P["7 prompts avec interdictions"] -.->|commente sans arbitrer| S
  end
  U["Interface React 19"] --> E
  W["Worker Hono · /api/chain"] --> E
  N["n8n · 17 nœuds"] --> W
```

| Fichier | Rôle |
| --- | --- |
| [`src/lib/dataset.ts`](src/lib/dataset.ts) | Source unique : opération, 18 règles, 7 prompts, jeux nominal et perturbé |
| [`src/lib/engine.ts`](src/lib/engine.ts) | Moteur : scores, poids taxable, douane, retards, risques, réconciliation, anomalies, journal |
| [`src/lib/office.ts`](src/lib/office.ts) | Écriture XLSX et DOCX sans dépendance (ZIP + XML) |
| [`src/lib/exports.ts`](src/lib/exports.ts) | Exports navigateur CSV, XLSX, JSON |
| [`src/pages/Cockpit.tsx`](src/pages/Cockpit.tsx) | Cockpit interactif : KPI, écarts, chaîne, alertes, journal |
| `src/pages/L0.tsx` … `L6.tsx` | Une fiche par étape, avec ses contrôles et ses exports |
| `src/worker/` | Worker Hono : `/api/health`, `/api/chain`, `/api/chain/:step` |
| `scripts/livrables/` | Génération des livrables (PDF, DOCX, XLSX) et du manifeste |

Socle : **React 19**, **Vite 8**, **TypeScript strict**, **Tailwind CSS 4**, **Hono**
sur **Cloudflare Workers**. La configuration de déploiement est fournie
([`deploy.json`](deploy.json), [`wrangler.jsonc`](wrangler.jsonc)).

## 7. Règles, IA et traçabilité

Chaque exécution produit :

- **18 règles numérotées** (`RG-L0-01` … `RG-L6-02`), dont **5 bloquantes** ;
- **7 prompts encadrés** (`PR-L0` … `PR-L6`), avec interdictions explicites ;
- **26 entrées de journal** horodatées, exportables en JSON/CSV ;
- **10 événements d'expédition** comparés à l'arrivée prévue.

<details>
<summary><strong>Les 18 règles, par étape</strong></summary>

| Règle | Type | Bloquante | Expression |
| --- | --- | :---: | --- |
| `RG-L0-01` | garde-fou | oui | Σ poids critères = 100 ; sinon scores non calculés et statut « bloqué » |
| `RG-L0-02` | calcul | — | score_prix = 5 × min(prix) / prix ; score_volume = 5 × volume / max(volume) |
| `RG-L0-03` | calcul | — | score_final = Σ(poids × note) / (Σ poids × 5) × 100 |
| `RG-L1-01` | contrôle | — | obligation sans source ou sans date → statut « non sourcé » + anomalie majeure |
| `RG-L1-02` | calcul | — | part sourcée = obligations sourcées / obligations applicables |
| `RG-L2-01` | calcul | — | poids taxable = max(poids brut ; volume × 333 kg/m³) |
| `RG-L2-02` | calcul | — | coût complet = fret × (1 + BAF) + assurance + (valeur × 8 % / 365 × jours) |
| `RG-L2-03` | validation | — | offre éligible si délai ≤ 8 jours ; écart < 2 % → retenir la plus rapide |
| `RG-L3-01` | contrôle | oui | quantité facture ≠ quantité colisage → contrôle bloquant, dossier non validé |
| `RG-L3-02` | contrôle | oui | poids brut ≤ poids net → incohérence bloquante |
| `RG-L3-03` | garde-fou | oui | aucune DUM déposée : sortie « dossier préparatoire, non officiel » |
| `RG-L4-01` | contrôle | — | identifiant d'événement déjà ingéré → doublon ignoré + anomalie |
| `RG-L4-02` | contrôle | — | livraison horodatée avant l'arrivée → incohérence de séquence (majeure) |
| `RG-L4-03` | calcul | — | retard = horodatage − ETA ; alerte si > 0 |
| `RG-L5-01` | calcul | — | criticité = probabilité × gravité ; ≤ 4 faible, 5–9 moyen, 10–16 élevé, ≥ 17 critique |
| `RG-L5-02` | validation | — | montant ≥ 25 000 EUR et impayé ≥ 10 → crédit documentaire recommandé |
| `RG-L6-01` | contrôle | oui | Σ lignes de coût = total ; sinon réconciliation refusée |
| `RG-L6-02` | calcul | — | écart > 10 % → ligne signalée au plan d'amélioration |

</details>

<details>
<summary><strong>Les 7 prompts et leurs garde-fous</strong></summary>

| Prompt | Rôle | Garde-fou |
| --- | --- | --- |
| `PR-L0` | Analyste sourcing | Scores et classement calculés hors LLM ; le modèle ne fait que commenter. |
| `PR-L1` | Veille réglementaire | RAG fermé sur le corpus fourni, citations obligatoires, aucune conclusion de conformité. |
| `PR-L2` | Responsable transport | Montants calculés par le moteur, jamais recalculés par le modèle. |
| `PR-L3` | Assistant déclarant | Aucune DUM, espèce tarifaire et taxation soumises à revue experte. |
| `PR-L4` | Exploitant logistique | Classification et détection de retard par règles ; le modèle rédige seulement. |
| `PR-L5` | Risk manager | Aucune opération bancaire ou d'assurance ; criticité calculée par barème. |
| `PR-L6` | Contrôleur de gestion | KPI calculés par règles ; synthèse et priorisation proposées à la direction. |

</details>

L'IA rédige des commentaires et extrait des champs ; elle ne calcule ni ne décide.
Les calculs, contrôles et arbitrages sont déterministes et rejouables : même entrée,
même sortie.

## 8. Résultats du run nominal

| Indicateur | Valeur produite par le moteur |
| --- | --- |
| Valeur de l'opération | 28 800,00 EUR (1 200 × 24,00) |
| Classement sourcing | Naturelle Distribution 93,5 · Botanique & Co 84,1 · Maison du Levant 62,7 |
| Poids taxable retenu | 2 331 kg — max(500 kg ; 7 m³ × 333) |
| Comparateur transport | Atlas Freight 2 501,70 EUR contre 2 618,67 EUR, soit −116,97 EUR |
| Valeur en douane | 312 480 MAD (28 800 × 10,85) |
| Champs douaniers exploitables | 12 / 16 |
| Suivi | transit 8,1 jours · retard 17,8 h · 3 alertes · 2 incidents |
| Risques | couverture 81,3 % · exposition 20 160 EUR · crédit documentaire à 72 EUR |
| Performance | 3 300,20 EUR de coûts pour 3 262 EUR budgétés (+1,2 %) · marge nette 50,2 % |
| Gain de temps estimé | 16 h → 2,1 h (−86,9 %) |

<table>
  <tr>
    <td width="33%" align="center"><img src="docs/images/02-sourcing.png" alt="L0 Sourcing"><br><sub><strong>L0</strong> — matrice scorée et décision du comité</sub></td>
    <td width="33%" align="center"><img src="docs/images/04-douane.png" alt="L3 Douane"><br><sub><strong>L3</strong> — valeur en douane et contrôles bloquants</sub></td>
    <td width="33%" align="center"><img src="docs/images/05-performance.png" alt="L6 Performance"><br><sub><strong>L6</strong> — budget vs réalisé et plan d'amélioration</sub></td>
  </tr>
</table>

## 9. Garde-fous : le jeu perturbé

Le jeu perturbé modifie les entrées critiques, à identifiant constant. La chaîne
recalcule tout et s'arrête là où une règle l'exige : **12 anomalies, dont 2 bloquantes**.

| Entrée dégradée | Réaction attendue |
| --- | --- |
| Poids des critères à 110 % | score L0 **bloqué**, aucune recommandation diffusée |
| Surcharge Atlas à 9 % | écart ramené sous le seuil → **Maghreb Logistique** retenu |
| Colisage 1 140 contre 1 200 facturés | contrôle **bloquant**, 10/16 champs, dossier non validé |
| EUR.1 absent | préférence tarifaire non invoquable, anomalie majeure |
| Doublons EVT-005 et EVT-006 | événements ignorés, anomalies mineures |
| Réception horodatée avant l'arrivée | anomalie majeure de séquence |
| Paiement à 60 jours sans lettre de crédit | criticité « critique », couverture 75 % |

## 10. Automatisation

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

## 11. Documentation

Tout le dossier de soutenance est rangé dans [`docs/`](docs/README.md).

| Document | Contenu |
| --- | --- |
| [`docs/marche/ETUDE-MARCHE.md`](docs/marche/ETUDE-MARCHE.md) | Étude de marché sourcée et trois arbitrages justifiés : transport, assurance, paiement |
| [`docs/presentation/index.html`](docs/presentation/index.html) | Support de soutenance, 25 diapositives A4 paysage imprimables en PDF |
| [`docs/demonstration/GUIDE-DEMONSTRATION.md`](docs/demonstration/GUIDE-DEMONSTRATION.md) | Parcours de démonstration, chiffres attendus, questions courantes |
| [`docs/workflow/`](docs/workflow/README.md) | Contrat d'API, statuts, workflow n8n et une fiche par étape |
| [`docs/images/logigramme-workflow.pdf`](docs/images/logigramme-workflow.pdf) | Logigramme du workflow : décisions oui/non par étape, statuts et chemin de blocage unique |
| [`docs/livrables/`](docs/livrables/README.md) | Livrables générés depuis le moteur (Word, PDF, Excel) et manifeste |
| [`docs/dossier/DOSSIER-ARGANIA.docx`](docs/dossier/DOSSIER-ARGANIA.docx) | Dossier de soutenance Word : marché, arbitrages, chaîne et preuves |
| [`docs/dossier-export/`](docs/dossier-export/README.md) | Dossier d'export de 21 pages et cinq annexes (DUM, facture, CMR, colisage, ONSSA) |
| [`docs/video/`](docs/video/README.md) | Vidéo de 7 min 36, 20 séquences, voix neuronale, sous-titrée, et sa chaîne de production |
| [`docs/dashboard/index.html`](docs/dashboard/index.html) | Tableau de bord autonome, sans build, aligné sur le moteur |
| [`docs/produit/README.md`](docs/produit/README.md) | Dossier produit : fiche, conditionnement, nomenclature (BOM) et visuels |
| [`docs/conformite/README.md`](docs/conformite/README.md) | Table de contrôle : les sept étapes et les neuf pièces du cahier des charges, reliées aux fichiers du dépôt |

### Conformité au cahier des charges

Le dépôt couvre les sept étapes du sujet et les neuf pièces du dossier à remettre.
La table de contrôle complète, avec les écarts assumés, est dans
[`docs/conformite/README.md`](docs/conformite/README.md).

| # | Pièce exigée | Où elle se trouve |
| --- | --- | --- |
| 1 | Rapport professionnel | [`01_RAPPORT_PROFESSIONNEL.pdf`](docs/livrables/01_RAPPORT_PROFESSIONNEL.pdf) |
| 2 | Cartographie et flux | [`02_CARTOGRAPHIE_7_ETAPES.pdf`](docs/livrables/02_CARTOGRAPHIE_7_ETAPES.pdf) |
| 3 | Fiches techniques L0–L6 | [`03_FICHES_TECHNIQUES_AUTOMATISATION.xlsx`](docs/livrables/03_FICHES_TECHNIQUES_AUTOMATISATION.xlsx) |
| 4 | Sept livrables métier | [`04_LIVRABLES/`](docs/livrables/04_LIVRABLES/) |
| 5 | Jeux de données et dictionnaire | [`05_DATASETS_ENTREE.xlsx`](docs/livrables/05_DATASETS_ENTREE.xlsx) |
| 6 | Prompts, règles et workflow | [`06_PROMPTS_REGLES_WORKFLOW.xlsx`](docs/livrables/06_PROMPTS_REGLES_WORKFLOW.xlsx) |
| 7 | Captures et journaux | [`07_PREUVES_CAPTURES_JOURNAUX.docx`](docs/livrables/07_PREUVES_CAPTURES_JOURNAUX.docx) |
| 8 | Vidéo de démonstration | [`chaine-ia-export.mp4`](docs/video/chaine-ia-export.mp4) |
| 9 | Benchmark manuel / automatisé | [`09_BENCHMARK_MANUEL_AUTOMATISE.xlsx`](docs/livrables/09_BENCHMARK_MANUEL_AUTOMATISE.xlsx) |

### Arborescence

```
.
├── src/                 # application React, composants, pages et moteur TypeScript
│   ├── components/      # coquille, contexte de chaîne, graphiques, UI
│   ├── lib/             # moteur de règles, données, exports Office, orchestration
│   ├── pages/           # cockpit et une page par étape L0…L6
│   └── worker/          # Worker Cloudflare (API /api/chain)
├── tests/               # tests unitaires du moteur (node:test)
├── scripts/             # générateurs de documents, images et logigramme
├── docs/                # documentation, workflow n8n, livrables et dossier
├── public/              # ressources statiques
├── .github/             # CI, modèles d'issue et de pull request
└── package.json         # scripts et dépendances
```

Le tableau de bord est publié en ligne :
<https://argania-export-dashboard-y7d9px.freebuff.site>.

Le support de soutenance reste dans le dépôt —
[`docs/presentation/index.html`](docs/presentation/index.html) — car GitHub Pages
n'est pas disponible pour un dépôt privé sur le plan actuel. Il se sert en local :

```sh
python -m http.server 8099 --directory docs
# puis http://localhost:8099/presentation/index.html
```

## 12. Reproduire les preuves

| Commande | Effet |
| --- | --- |
| `bun run typecheck` | Contrôle TypeScript strict |
| `bun run test` | Tests unitaires du moteur, de l'orchestration, du Worker et des snapshots |
| `bun run test:demos` | Tests des deux démonstrateurs (`adil-decision/`, `exportflow/`), 34 tests |
| `bun run build` | Build client + Worker Cloudflare |
| `bun run livrables` | Régénère les livrables et leur manifeste dans `docs/livrables/` |
| `python scripts/gen-dossier.py` | Reconstruit le dossier de soutenance Word |
| `python scripts/gen-dossier-export.py` | Reconstruit le dossier d'export PDF de 21 pages |
| `python scripts/gen-annexes-export.py` | Régénère les cinq annexes PNG |

| Affirmation | Où la vérifier |
| --- | --- |
| 18 règles, dont 5 bloquantes | [`src/lib/dataset.ts`](src/lib/dataset.ts), tableau `RULES` |
| 26 entrées de journal | [`docs/livrables/07_JOURNAL_nominal.xlsx`](docs/livrables/07_JOURNAL_nominal.xlsx) |
| Huit pièces générées (n° 1–7 et 9) et run courant | [`docs/livrables/MANIFESTE.txt`](docs/livrables/MANIFESTE.txt) |
| Vidéo de démonstration | [`docs/video/chaine-ia-export.mp4`](docs/video/chaine-ia-export.mp4) |
| Capture du cockpit dans le rapport | [`docs/livrables/01_RAPPORT_PROFESSIONNEL.pdf`](docs/livrables/01_RAPPORT_PROFESSIONNEL.pdf), page 6 |
| Deux scénarios, 12 anomalies | Bouton « Perturbé » dans le cockpit ; 2 bloquantes |
| Workflow de 17 nœuds | [`docs/workflow/n8n/argania-export-7-etapes.json`](docs/workflow/n8n/argania-export-7-etapes.json) |
| Types et build | Badge CI en haut de ce README |

## 13. Limites et avertissement

- **Données fictives** : prix, cotations, notes, taux et coûts de l'opération sont
  estimés pour la démonstration.
- **Aucune connexion officielle** : ni PortNet, ni ADII, ni CPNP, ni ONSSA. Le dossier
  douanier est préparatoire, jamais une déclaration déposée.
- **Aucune exécution** : pas de paiement, pas de contrat d'assurance, pas de
  certification émise. Les instruments sont recommandés, pas souscrits.
- **Données de marché** : publiques et sourcées (Morocco Foodex, Import Promotion Desk,
  LesEco, Mordor) ; elles donnent des ordres de grandeur, pas une vérité comptable.
- **Gains de temps et taux d'erreur** : estimations déclarées, mesurées dans la chaîne,
  pas sur un système de production.
- **Ce que ce dépôt n'est pas** : un logiciel de dédouanement, un ERP, un service
  bancaire ou un outil de conformité réglementaire.

## 14. Auteur

**Aymane Rouchdi** — Apogée 24010384 — ENCG Settat.

Projet professionnel de fin de module (2026) : rendre une opération d'exportation
marocaine reproductible, contrôlée et auditable, du sourcing au paiement.

Code distribué sous [licence MIT](LICENSE).

---

<p align="center">
  <sub>Données estimatives et fictives · Projet académique · ENCG Settat · 2026</sub>
</p>
