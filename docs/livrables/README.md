# Livrables — chaîne IA export (Argania Cosmétique)

Opération **EXP-2026-014** · run nominal **RUN-20261119215309-N** · 1 200 flacons · 28 800,00 EUR · Casablanca → Lyon.

Ces fichiers sont **générés depuis le code** par `npm run livrables` : ils reprennent les résultats du moteur
de règles (`src/lib/engine.ts`), pas une saisie manuelle. Les données sont estimatives et fictives ;
aucun système officiel n’est connecté, aucun document n’est déposé.

La pièce n° 8 du cahier des charges — la vidéo de démonstration — est produite par la chaîne
décrite dans [`docs/video/README.md`](../video/README.md) et n’est pas régénérée par `npm run livrables`.

## Les neuf pièces du cahier des charges

`npm run livrables` produit huit de ces neuf pièces (n° 1–7 et 9) ; la vidéo (n° 8)
reste produite par la chaîne vidéo décrite plus haut.

| # | Livrable | Fichiers |
| --- | --- | --- |
| 1 | Rapport professionnel : contexte, objectifs, diagnostic, architecture, technologies, méthode, résultats, limites, recommandations | `01_RAPPORT_PROFESSIONNEL.docx` · `.pdf` |
| 2 | Cartographie complète des sept étapes et schéma des flux de données | `02_CARTOGRAPHIE_7_ETAPES.docx` · `.pdf` |
| 3 | Fiches techniques d’automatisation L0 à L6 | `03_FICHES_TECHNIQUES_AUTOMATISATION.xlsx` |
| 4 | Sept livrables métier effectivement générés | `04_LIVRABLES/` |
| 5 | Jeux de données nominal et perturbé, dictionnaire des champs | `05_DATASETS_ENTREE.xlsx` |
| 6 | Prompts, scripts, paramétrages, règles, workflow exportable | `06_PROMPTS_REGLES_WORKFLOW.xlsx` + `docs/workflow/n8n/` |
| 7 | Captures d’écran et journaux d’exécution | `07_PREUVES_CAPTURES_JOURNAUX.docx` · `07_JOURNAL_*.xlsx` |
| 8 | Vidéo de démonstration (produite séparément) | [`../video/chaine-ia-export.mp4`](../video/chaine-ia-export.mp4) |
| 9 | Tableau comparatif manuel / automatisé et hypothèses | `09_BENCHMARK_MANUEL_AUTOMATISE.xlsx` |

## Livrables métier (étape par étape)

| Étape | Métier | Fichier | Statut nominal |
| --- | --- | --- | --- |
| L0 | Achats | `04_LIVRABLES/EXP-2026-014_L0_nominal.xlsx` | validé |
| L1 | Conformité | `04_LIVRABLES/EXP-2026-014_L1_nominal.docx` + `.xlsx` | à valider |
| L2 | Transport | `04_LIVRABLES/EXP-2026-014_L2_nominal.xlsx` | validé |
| L3 | Douane | `04_LIVRABLES/EXP-2026-014_L3_nominal.docx` + `.xlsx` + `.json` | à valider |
| L4 | Exploitation | `04_LIVRABLES/EXP-2026-014_L4_nominal.xlsx` + `.csv` | validé |
| L5 | Finance | `04_LIVRABLES/EXP-2026-014_L5_nominal.xlsx` | validé |
| L6 | Direction | `04_LIVRABLES/EXP-2026-014_L6_nominal.xlsx` + `.pdf` + `EXP-2026-014_L6_regeneration.xlsx` | validé |

## Preuve de régénération — L6

Le tableau de bord L6 est régénéré sans saisie manuelle : le même moteur, rejoué sur un jeu dont des données
d’entrée changent, produit un second tableau de bord horodaté. Le détail est dans
`04_LIVRABLES/EXP-2026-014_L6_regeneration.xlsx` (entrées modifiées, avant/après, lignes recalculées, journal L6 des deux runs).

| Preuve exigée | Où elle se trouve |
| --- | --- |
| Fichier produit sur le jeu d’essai | `04_LIVRABLES/EXP-2026-014_L6_nominal.xlsx` et `.pdf` |
| Capture d’écran du tableau de bord | `07_PREUVES_CAPTURES_JOURNAUX.docx` (écran L6 « analyse post-opérationnelle ») |
| Export du workflow | `06_PROMPTS_REGLES_WORKFLOW.xlsx` et `docs/workflow/n8n/argania-export-7-etapes.json` |
| Journal d’exécution | `07_JOURNAL_nominal.xlsx` et `07_JOURNAL_perturbe.xlsx`, étape L6 |
| Régénération après modification d’entrées | `04_LIVRABLES/EXP-2026-014_L6_regeneration.xlsx` — 3 300,20 EUR → 3 429,80 EUR |
| Rejeu à une seule entrée modifiée | même classeur, feuille « Variante 1 entrée » — B4 145,00 EUR → 178,00 EUR, 3 300,20 EUR → 3 333,20 EUR |

## Chiffres du run nominal

| Indicateur | Valeur |
| --- | --- |
| Sourcing | Naturelle Distribution 93,5 · Botanique & Co 84,1 · Maison du Levant 62,7 |
| Transport retenu | Atlas Freight — 2 501,70 EUR |
| Valeur en douane | 312 480 MAD |
| Risques | couverture 81,3 % · Crédit documentaire irrévocable confirmé |
| Coûts | 3 300,20 EUR réalisés pour 3 262,00 EUR budgétés · marge 50,2 % |
| Traçabilité | 18 règles · 7 prompts · 26 entrées de journal |

## Régénérer

```sh
npm run livrables
```

Le script compile `scripts/livrables/` avec Vite, exécute le moteur sur les deux scénarios puis réécrit
ces fichiers. Le journal, les anomalies et les montants suivent donc automatiquement toute évolution des règles.

## Fichiers produits

| Fichier | Rôle | Taille |
| --- | --- | --- |
| `01_RAPPORT_PROFESSIONNEL.docx` | Rapport professionnel (Word) | 564.5 Ko |
| `01_RAPPORT_PROFESSIONNEL.pdf` | Rapport professionnel (PDF) | 491.2 Ko |
| `02_CARTOGRAPHIE_7_ETAPES.docx` | Cartographie des sept étapes et flux | 73.5 Ko |
| `02_CARTOGRAPHIE_7_ETAPES.pdf` | Cartographie (PDF) | 57.0 Ko |
| `03_FICHES_TECHNIQUES_AUTOMATISATION.xlsx` | Fiches techniques L0–L6 | 45.0 Ko |
| `04_LIVRABLES/EXP-2026-014_L0_nominal.xlsx` | L0 — sourcing scoré | 27.8 Ko |
| `04_LIVRABLES/EXP-2026-014_L1_nominal.xlsx` | L1 — conformité (classeur) | 22.7 Ko |
| `04_LIVRABLES/EXP-2026-014_L1_nominal.docx` | L1 — fiche réglementaire | 33.6 Ko |
| `04_LIVRABLES/EXP-2026-014_L2_nominal.xlsx` | L2 — comparateur transport | 24.2 Ko |
| `04_LIVRABLES/EXP-2026-014_L3_nominal.xlsx` | L3 — préparation douanière (classeur) | 23.6 Ko |
| `04_LIVRABLES/EXP-2026-014_L3_nominal.docx` | L3 — fiche douanière | 37.3 Ko |
| `04_LIVRABLES/EXP-2026-014_L3_nominal.json` | L3 — export JSON déclarant | 5.2 Ko |
| `04_LIVRABLES/EXP-2026-014_L4_nominal.xlsx` | L4 — journal d’expédition | 23.3 Ko |
| `04_LIVRABLES/EXP-2026-014_L4_nominal.csv` | L4 — journal CSV (Excel FR) | 1.2 Ko |
| `04_LIVRABLES/EXP-2026-014_L5_nominal.xlsx` | L5 — registre de risques | 24.0 Ko |
| `04_LIVRABLES/EXP-2026-014_L6_nominal.xlsx` | L6 — tableau de bord des coûts | 20.9 Ko |
| `04_LIVRABLES/EXP-2026-014_L6_nominal.pdf` | L6 — tableau de bord (PDF) | 24.4 Ko |
| `04_LIVRABLES/EXP-2026-014_L6_regeneration.xlsx` | L6 — preuve de régénération (entrée modifiée) | 34.2 Ko |
| `05_DATASETS_ENTREE.xlsx` | Jeux nominal et perturbé + dictionnaire | 86.5 Ko |
| `06_PROMPTS_REGLES_WORKFLOW.xlsx` | Prompts, règles, paramètres et workflow | 34.6 Ko |
| `07_PREUVES_CAPTURES_JOURNAUX.docx` | Preuves : captures et journaux | 2143.6 Ko |
| `07_JOURNAL_nominal.xlsx` | Journal du run nominal | 27.5 Ko |
| `07_JOURNAL_perturbe.xlsx` | Journal du run perturbé | 33.2 Ko |
| `09_BENCHMARK_MANUEL_AUTOMATISE.xlsx` | Comparatif et hypothèses | 18.1 Ko |
