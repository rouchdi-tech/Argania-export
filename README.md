# Chaîne IA import-export — Argania Cosmétique

Cockpit d'une chaîne d'automatisation en sept étapes (L0 → L6) appliquée à une
seule opération d'exportation marocaine : **EXP-2026-014**, 1 200 flacons
d'huile d'argan bio exportés de Casablanca vers Lyon en Incoterms® 2020 FCA.

Toutes les données sont **estimatives et fictives** : prix, cotations, délais,
notes de partenaires, taux de change, coûts. Aucun système officiel (PortNet,
ADII, CPNP, ONSSA) n'est connecté et aucune déclaration, aucun paiement ni
contrat d'assurance n'est exécuté.

## Ce que produit l'application

Un livrable natif par étape, avec journal d'exécution et anomalies :

| Étape | Livrable | Export |
| --- | --- | --- |
| L0 | Matrice de sélection scorée + note de marché | XLSX, CSV, PDF |
| L1 | Fiche réglementaire sourcée + check-list | DOCX, XLSX, CSV |
| L2 | Comparateur de cotations + dossier transport | XLSX, CSV, PDF |
| L3 | Dossier douanier préparatoire | DOCX, XLSX, JSON |
| L4 | Journal d'événements + rapport d'alertes | CSV, XLSX, PDF |
| L5 | Registre de risques + contrôle paiement | XLSX, CSV, PDF |
| L6 | Tableau de bord + plan d'amélioration | XLSX, CSV, PDF |

Le **jeu nominal** est cohérent ; le **jeu perturbé** dégrade sept entrées pour
démontrer les garde-fous (poids à 110 %, BAF à 9 %, écart facture/colisage,
EUR.1 absent, doublon d'événement, séquence incohérente, paiement non garanti).

## Run it

```sh
npm install        # ou bun install
npm run dev        # http://localhost:5305
npm run build      # dist/client + dist/creative_agency/index.js
npm run typecheck
```

## Structure

- **`src/lib/dataset.ts`** — entreprise, opération, jeux nominal/perturbé,
  critères, partenaires, cotations, obligations, champs douaniers, événements,
  risques, budgets, règles, prompts, dictionnaire des champs, hypothèses.
- **`src/lib/engine.ts`** — moteur déterministe : scores, poids taxable, coût
  complet, contrôles douaniers, retards, criticité, réconciliation. Produit les
  sept résultats, le journal, les alertes et les anomalies.
- **`src/lib/xlsx.ts`** et **`src/lib/docx.ts`** — écriture XLSX (SpreadsheetML) et
  DOCX (WordprocessingML) natives, sans dépendance, sur un socle ZIP commun
  (`src/lib/office.ts`). **`src/lib/exports.ts`** — XLSX, DOCX, CSV (BOM, `;`),
  JSON, Markdown.
- **`src/pages/`** — cockpit, une page par étape, dossier de livraison.
- **`src/components/`** — coquille et rail d'étapes, composants d'interface,
  panneau de traçabilité (anomalies + journal).
- **`src/worker/index.ts`** — Worker Hono : `GET /api/health` et service des
  assets. Le moteur tourne côté navigateur, les fichiers sont générés localement.

## Notes

- L1 et L3 s'exportent en **DOCX natif** (titres, tableaux, encadrés, en-tête
  avec l'identifiant d'opération et la mention « données estimatives », pied de
  page « Page X sur Y ») ; les
  autres livrables s'obtiennent en PDF par l'impression du navigateur
  (destination « Enregistrer au format PDF »).
- Les sources réglementaires citées doivent être re-téléchargées et datées
  avant tout dépôt réel ; l'espèce tarifaire reste soumise à un expert douane.
- `scripts/postbuild.mjs` nettoie `dist/` des fichiers refusés par l'uploader
  (fichiers cachés, source maps) ; `deploy.json` pointe sur cette sortie.
