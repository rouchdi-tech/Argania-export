# 🌿 Chaîne IA export — *Argania Cosmétique*

> **Une opération d'exportation marocaine rendue reproductible, contrôlée et auditable :**
> sept étapes métier, sept livrables natifs, un identifiant unique, dix-huit règles
> versionnées et une IA cantonnée à la rédaction.

[![CI](https://github.com/rouchdi-tech/Argania-export/actions/workflows/ci.yml/badge.svg)](https://github.com/rouchdi-tech/Argania-export/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Données](https://img.shields.io/badge/donn%C3%A9es-estimatives%20%C2%B7%20fictives-b45309)
![React](https://img.shields.io/badge/React-19-61dafb)
![Vite](https://img.shields.io/badge/Vite-8-646cff)

---

## 🎯 Cas fil rouge

**Argania Cosmétique SARL** expédie **1 200 flacons d'huile d'argan bio**
de Casablanca à Lyon, en Incoterms® 2020 FCA, pour **28 800 EUR**.

| | |
| --- | --- |
| 📍 Origine | Casablanca (Aïn Sebaâ), Maroc |
| 🚢 Destination | Lyon, France |
| 📦 Volume | 1 200 flacons · 100 cartons · 5 palettes |
| 💶 Valeur | 28 800 EUR (1 200 × 24,00 EUR) |
| 🗓️ Expédition | 2026-11-02 → ETA 2026-11-09 |

---

## 🌍 Vision globale de l'opération

```text
   MAROC  ──►  TRANSPORT  ──►  DOUANE  ──►  LYON
   (sourcing, conformité)      (déclarant)    (réception, finance)
```

La chaîne couvre **tout le cycle export** : sourcing & développement,
conformité réglementaire, transport & logistique, dédouanement, exploitation
terrain, finance & risque, pilotage direction. Chaque étape produit un livrable
natif (XLSX, DOCX, CSV, JSON), horodaté et traçable, avec un identifiant
unique d'opération.

> ⚠️ **Toutes les données sont estimatives et fictives.** Aucun système officiel
> (PortNet, ADII, CPNP, ONSSA) n'est connecté, aucune déclaration n'est déposée,
> aucun paiement ni contrat d'assurance n'est exécuté : la chaîne produit des
> documents **préparatoires**.

---

## 📦 Le produit

Huile d'argan cosmétique bio — flacon verre ambré 100 ml, étiqueté
*Argania / Botanique & Co*, référence **EXP-2026-014**.

<p align="center">
  <img src="docs/produit/images/01-flacon-hero.png" alt="Flacon hero" width="32%" />
  <img src="docs/produit/images/03-rituel-argan.png" alt="Présentation produit" width="32%" />
  <img src="docs/produit/images/05-palette-expedition.png" alt="Palette expédition" width="32%" />
</p>

> Dossier produit complet : [`docs/produit/README.md`](docs/produit/README.md)
> (fiche produit, conditionnement, nomenclature BOM, visuels).

---

## ⚙️ Ce que produit la chaîne

| Étape | Métier | Livrable | Formats | Statut nominal |
| --- | --- | --- | --- | --- |
| **L0** | Achats / développement | Matrice scorée, note de marché, décision du comité | XLSX · CSV | `valide` |
| **L1** | Conformité / qualité | Fiche réglementaire sourcée, check-list documentaire | DOCX · XLSX · CSV | `à valider` |
| **L2** | Transport | Comparateur de cotations, dossier d'expédition | XLSX · CSV | `valide` |
| **L3** | Déclarant / douane | Fiche douanière préparatoire, contrôles de cohérence | DOCX · XLSX · JSON | `à valider` |
| **L4** | Exploitation | Journal d'événements, rapport d'écarts client | CSV · XLSX | `valide` |
| **L5** | Finance / risk manager | Registre de risques, note de choix du paiement | XLSX · CSV | `valide` |
| **L6** | Direction | Tableau de bord des coûts, plan d'amélioration | XLSX · CSV | `valide` |

Chaque page porte la fiche technique de son étape (utilisateur, problème,
entrées, workflow, validation, indicateur), les contrôles exécutés et son
journal horodaté. Les PDF s'obtiennent par impression ; L1 et L3 disposent en
plus d'un **DOCX natif paginé** avec en-tête d'opération et mention « données
estimatives ».

---

## 🚀 Démarrage rapide

```sh
npm install
npm run dev        # http://localhost:5305
npm run typecheck  # contrôle des types (strict)
npm run build      # dist/client + Worker
```

1. `/` — cockpit : indicateurs du run, sept étapes, anomalies, dossier.
2. `/l0` … `/l6` — une page par étape : fiche technique, tableaux, exports.
3. `/dossier` — rapport, cartographie, règles, prompts, journal complet.
4. Le rail gauche bascule entre **jeu nominal** et **jeu perturbé** : une entrée
   change, les sept livrables et le journal sont recalculés au même identifiant.

---

## 📊 Chiffres du run nominal

| Indicateur | Valeur |
| --- | --- |
| Valeur de l'opération | 28 800 EUR (1 200 × 24,00) |
| Poids taxable retenu | 2 331 kg — max(500 kg ; 7 m³ × 333) |
| Comparateur transport | 2 618,67 EUR vs 2 501,70 EUR → Atlas Freight, −116,97 EUR (−4,5 %) |
| Valeur en douane | 312 480 MAD (28 800 × 10,85) |
| Champs douaniers exploitables | 12 / 16, 4 contrôles conformes sur 6 |
| Suivi | retard 17,8 h, transit 8,1 jours, 3 alertes, 2 incidents |
| Risques | couverture 81,3 %, exposition 20 160 EUR, LC recommandée (72 EUR) |
| Performance | 3 300,20 EUR pour 3 262 EUR budgétés (+1,2 %), marge nette 50,2 % |
| Gain de temps estimé | 16 h → 2,1 h (−86,9 %) |
| Traçabilité | 18 règles, 7 prompts, 26 entrées de journal, 4 anomalies (0 bloquante) |

---

## 🛡️ Garde-fous : le jeu perturbé

Sept entrées dégradées, mêmes identifiants : la chaîne recalcule tout et
s'arrête là où une règle l'exige (12 anomalies dont 2 bloquantes,
`executable: false`).

| Entrée dégradée | Réaction attendue |
| --- | --- |
| Poids des critères = 110 % | score L0 **bloqué**, aucune recommandation diffusée |
| Surcharge Atlas à 9 % | écart 0,15 % < 2 % → **Maghreb Logistique** retenu (délai) |
| Colisage 1 140 vs 1 200 facturés | contrôle **bloquant**, 10/16 champs, dossier non validé |
| EUR.1 absent | préférence tarifaire non invoquable, anomalie majeure |
| Doublon EVT-006 | événement ignoré, anomalie mineure |
| Réception avant arrivée | anomalie majeure de séquence |
| Paiement 60 j sans LC | criticité 20 « critique », couverture 75 % |

---

## 🤖 Automatisation (n8n et API)

Le cockpit montre la chaîne ; un orchestrateur la pilote. Le Worker expose le
même moteur :

```sh
curl -s -X POST http://localhost:5305/api/chain \
  -H 'content-type: application/json' -d '{"scenario":"perturbe"}'
```

- `POST /api/chain` — exécute les sept étapes et renvoie le paquet d'orchestration
  (statuts `valide` / `à valider` / `bloqué`, indicateurs, anomalies, journal).
- `GET /api/chain/:step?scenario=` — une étape et ses lignes de journal.
- Workflow n8n **17 nœuds**, un garde-fou par étape, chemin de blocage unique,
  validation humaine, dossier archivable : [`docs/workflow/`](docs/workflow/README.md).

![Logigramme du workflow](docs/images/logigramme-workflow.svg)

*Logigramme complet : [`docs/images/logigramme-workflow.svg`](docs/images/logigramme-workflow.svg)
(vectoriel) et [`docs/images/logigramme-workflow.png`](docs/images/logigramme-workflow.png)
(3000 × 3804) — régénérés par `python scripts/gen-logigramme.py`.*

---

## 📚 Documentation

Tout le dossier de soutenance est rangé dans [`docs/`](docs/README.md) :

| Document | Contenu |
| --- | --- |
| [`docs/marche/ETUDE-MARCHE.md`](docs/marche/ETUDE-MARCHE.md) | Étude de marché sourcée et **trois arbitrages justifiés** : transport, assurance, paiement |
| [`docs/presentation/index.html`](docs/presentation/index.html) | Support de soutenance, **25 diapositives** A4 paysage, imprimable en PDF |
| [`docs/demonstration/GUIDE-DEMONSTRATION.md`](docs/demonstration/GUIDE-DEMONSTRATION.md) | Parcours de démonstration de 6 minutes, chiffres attendus, questions courantes |
| [`docs/workflow/`](docs/workflow/README.md) | Contrat d'API, statuts, workflow n8n, une fiche par étape |
| [`docs/produit/README.md`](docs/produit/README.md) | Dossier produit : fiche, conditionnement, nomenclature (BOM), photos réelles |
| [`docs/livrables/`](docs/livrables/README.md) | Neuf livrables générés depuis le moteur (Word, PDF, Excel) |
| [`docs/dossier/DOSSIER-ARGANIA.docx`](docs/dossier/DOSSIER-ARGANIA.docx) | Dossier de soutenance Word : marché, arbitrages, chaîne, preuves |
| [`docs/video/`](docs/video/README.md) | Vidéo narrée de 5 min 55, 17 séquences, voix neuronale, musique douce, sous-titrée, portrait de l'auteur et dépôt GitHub en clôture |

GitHub affiche le HTML comme du code : pour voir le support en diapositives,
`python -m http.server 8099 --directory docs` puis
<http://localhost:8099/presentation/index.html>.

---

## 🏗️ Architecture et arborescence

```text
src/lib/dataset.ts   →  engine.ts  →  pages L0…L6  →  exports XLSX / DOCX / CSV / JSON
                          │
                          └─ journal · anomalies · alertes · statuts d'étape
                          └─ orchestration.ts →  API Worker  →  n8n
```

```text
├─ src/
│  ├─ lib/          dataset, moteur, exports Office, orchestration
│  ├─ pages/        cockpit, sept étapes, dossier de preuves
│  ├─ components/   coquille, interface, panneau de traçabilité
│  └─ worker/       Worker Hono : /api/health, /api/chain, /api/chain/:step
├─ docs/
│  ├─ livrables/    neuf livrables générés (DOCX, PDF, XLSX) + manifeste
│  ├─ marche/       étude de marché sourcée + arbitrages
│  ├─ presentation/ support de soutenance (HTML autonome, impression PDF)
│  ├─ workflow/     README, etapes/L0…L6, n8n (workflow importable)
│  ├─ produit/      dossier produit : fiche, BOM, photos réelles
│  ├─ video/        MP4, sous-titres, script, voix, montage
│  ├─ images/       captures du run nominal + logigramme (SVG)
│  └─ dossier/      dossier de soutenance Word
├─ .github/workflows/ci.yml   types, build, intégrité de la documentation
└─ scripts/                   livrables, logigramme, dossier, nettoyage (Windows)
```

Technique : **React 19, Vite 8, TypeScript strict, Hono sur Worker Cloudflare,
Tailwind 4**. Aucune dépendance ajoutée pour les exports : XLSX et DOCX sont
écrits sur un socle ZIP/XML interne (`src/lib/office.ts`).

---

## 📤 Exports

| Format | Usage |
| --- | --- |
| XLSX | classeur multi-feuilles par étape, en-têtes d'opération |
| DOCX | L1 et L3 : document paginé, en-tête et pied de page natifs |
| CSV | `;` avec BOM, ouvrable directement dans Excel français |
| JSON | fiche structurée (douane, orchestration) |
| Markdown / PDF | synthèse lisible, impression navigateur |

---

## 👤 Auteur

**AYMANE ROUCHDI** — Apogée 24010384 — futur lauréat de **L'ENCG SETTAT**, passionné par la
**transformation digitale de la supply chain**.

Ce projet est un projet professionnel de fin de module (2026) : une chaîne
d'exportation marocaine rendue reproductible, contrôlée et auditable grâce à
l'IA, la traçabilité et l'automatisation.

> *« Rendre l'exportation marocaine lisible, contrôlée et répétable — du
> sourcing au paiement, une étape à la fois. »*

---

<p align="center">
  <sub>Données estimatives et fictives · Projet académique · ENCG SETTAT · 2026</sub>
</p>
