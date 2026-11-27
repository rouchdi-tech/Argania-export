# Conformité au cahier des charges

Feuillet d'une page à imprimer pour la soutenance : [`PARCOURS-JURY.md`](PARCOURS-JURY.md).

Ce dossier relie chaque exigence du sujet **« Projet professionnel de fin de module —
AI-Powered Import-Export »** aux fichiers réellement présents dans le dépôt. Il sert de
table de contrôle pour la soutenance : une ligne par étape, une ligne par pièce à remettre.

> **Données estimatives et fictives.** Aucun système officiel (PortNet, ADII, CPNP,
> ONSSA) n’est connecté. Aucune déclaration n’est déposée, aucun paiement ni contrat
> d’assurance n’est exécuté. Les documents produits sont **préparatoires**.

## 1. Les sept étapes obligatoires

Le cas fil rouge est unique : **Argania Cosmétique SARL**, opération `EXP-2026-014`,
1 200 flacons d’huile d’argan, FCA Casablanca → Lyon. Chaque étape reçoit les données
de la précédente sous le même identifiant.

| Étape | Activité métier | Livrable produit | Fichier de preuve | Statut nominal |
| --- | --- | --- | --- | --- |
| **L0** | Sourcing et étude de marché | Matrice de sélection scorée, note de marché, décision du comité | [`04_LIVRABLES/EXP-2026-014_L0_nominal.xlsx`](../livrables/04_LIVRABLES/EXP-2026-014_L0_nominal.xlsx) | `valide` |
| **L1** | Vérification réglementaire | Fiche réglementaire sourcée et check-list de conformité | [`04_LIVRABLES/EXP-2026-014_L1_nominal.docx`](../livrables/04_LIVRABLES/EXP-2026-014_L1_nominal.docx) · [`.xlsx`](../livrables/04_LIVRABLES/EXP-2026-014_L1_nominal.xlsx) | `à valider` |
| **L2** | Logistique internationale | Comparateur de cotations et dossier d’expédition | [`04_LIVRABLES/EXP-2026-014_L2_nominal.xlsx`](../livrables/04_LIVRABLES/EXP-2026-014_L2_nominal.xlsx) | `valide` |
| **L3** | Procédures douanières | Fiche préparatoire (espèce, valeur, origine) et contrôles de cohérence | [`04_LIVRABLES/EXP-2026-014_L3_nominal.docx`](../livrables/04_LIVRABLES/EXP-2026-014_L3_nominal.docx) · [`.xlsx`](../livrables/04_LIVRABLES/EXP-2026-014_L3_nominal.xlsx) · [`.json`](../livrables/04_LIVRABLES/EXP-2026-014_L3_nominal.json) | `à valider` |
| **L4** | Expédition et suivi | Journal d’événements, alertes de retard et rapport de réception | [`04_LIVRABLES/EXP-2026-014_L4_nominal.xlsx`](../livrables/04_LIVRABLES/EXP-2026-014_L4_nominal.xlsx) · [`.csv`](../livrables/04_LIVRABLES/EXP-2026-014_L4_nominal.csv) | `valide` |
| **L5** | Financement et risques | Registre de risques et note de choix du paiement | [`04_LIVRABLES/EXP-2026-014_L5_nominal.xlsx`](../livrables/04_LIVRABLES/EXP-2026-014_L5_nominal.xlsx) | `valide` |
| **L6** | Analyse post-opérationnelle | Tableau de bord des coûts et plan d’amélioration | [`04_LIVRABLES/EXP-2026-014_L6_nominal.xlsx`](../livrables/04_LIVRABLES/EXP-2026-014_L6_nominal.xlsx) · [`.pdf`](../livrables/04_LIVRABLES/EXP-2026-014_L6_nominal.pdf) | `valide` |

La preuve de régénération est fournie pour L6 : le même moteur, rejoué sur des entrées
modifiées, produit un second tableau de bord horodaté
([`EXP-2026-014_L6_regeneration.xlsx`](../livrables/04_LIVRABLES/EXP-2026-014_L6_regeneration.xlsx)).

## 2. Les neuf pièces du dossier à remettre

Huit de ces pièces sont générées dans [`docs/livrables/`](../livrables/) par
`bun run livrables` (n° 1–7 et 9) ; la neuvième, la vidéo (n° 8), est produite par la
chaîne de [`docs/video/`](../video/README.md). La pièce n° 4 regroupe les sept livrables
métier L0–L6, soit 13 fichiers natifs.

| # | Exigence du sujet | Où elle se trouve | État |
| --- | --- | --- | --- |
| 1 | Rapport professionnel : contexte, objectifs, diagnostic, architecture, technologies, méthode, résultats, limites, recommandations | [`01_RAPPORT_PROFESSIONNEL.pdf`](../livrables/01_RAPPORT_PROFESSIONNEL.pdf) · [`.docx`](../livrables/01_RAPPORT_PROFESSIONNEL.docx) | Présent |
| 2 | Cartographie complète des sept étapes et schéma des flux de données | [`02_CARTOGRAPHIE_7_ETAPES.pdf`](../livrables/02_CARTOGRAPHIE_7_ETAPES.pdf) · [`.docx`](../livrables/02_CARTOGRAPHIE_7_ETAPES.docx) · [logigramme](../images/logigramme-workflow.pdf) | Présent |
| 3 | Fiches techniques d’automatisation L0 à L6 | [`03_FICHES_TECHNIQUES_AUTOMATISATION.xlsx`](../livrables/03_FICHES_TECHNIQUES_AUTOMATISATION.xlsx) · [fiches Markdown](../workflow/README.md) | Présent |
| 4 | Sept livrables métier effectivement générés, avec leurs fichiers natifs | [`04_LIVRABLES/`](../livrables/04_LIVRABLES/) | Présent — 7 étapes, 13 fichiers |
| 5 | Jeux de données nominal et perturbé, dictionnaire des champs | [`05_DATASETS_ENTREE.xlsx`](../livrables/05_DATASETS_ENTREE.xlsx) | Présent |
| 6 | Prompts, scripts, paramétrages, règles et workflow exportable | [`06_PROMPTS_REGLES_WORKFLOW.xlsx`](../livrables/06_PROMPTS_REGLES_WORKFLOW.xlsx) · [workflow n8n](../workflow/n8n/argania-export-7-etapes.json) · [`src/lib/`](../../src/lib/) | Présent |
| 7 | Captures d’écran et journaux d’exécution permettant d’auditer les résultats | [`07_PREUVES_CAPTURES_JOURNAUX.docx`](../livrables/07_PREUVES_CAPTURES_JOURNAUX.docx) · [`07_JOURNAL_nominal.xlsx`](../livrables/07_JOURNAL_nominal.xlsx) · [`07_JOURNAL_perturbe.xlsx`](../livrables/07_JOURNAL_perturbe.xlsx) | Présent |
| 8 | Vidéo de démonstration ou démonstration reproductible en séance | [`chaine-ia-export.mp4`](../video/chaine-ia-export.mp4) · [guide de démonstration](../demonstration/GUIDE-DEMONSTRATION.md) | Présent |
| 9 | Tableau comparatif des performances manuel / automatisé et relevé des hypothèses | [`09_BENCHMARK_MANUEL_AUTOMATISE.xlsx`](../livrables/09_BENCHMARK_MANUEL_AUTOMATISE.xlsx) | Présent |

Le détail des fichiers générés, leurs tailles et le run courant figurent dans le
[manifeste](../livrables/MANIFESTE.txt) et l’[index des livrables](../livrables/README.md).

## 3. Architecture et séparation IA / règles

Le sujet impose une entrée de données, un stockage commun, un workflow, un traitement IA
pertinent, des règles métier, une validation, une génération de fichiers et un journal
d’exécution. La correspondance est directe :

| Exigence technique | Implémentation |
| --- | --- |
| Entrée de données unique | [`src/lib/dataset.ts`](../../src/lib/dataset.ts) — opération, jeux nominal et perturbé |
| Moteur de règles déterministe | [`src/lib/engine.ts`](../../src/lib/engine.ts) — 18 règles, 5 bloquantes |
| Traitement IA borné | 7 prompts (`PR-L0` … `PR-L6`) avec interdictions explicites |
| Validation humaine | Statuts `valide`, `à valider`, `bloqué` et chemin de blocage unique |
| Génération de fichiers | Exports XLSX, DOCX, CSV, JSON et PDF natifs |
| Journal d’exécution | 26 entrées horodatées, exportables |
| Automatisation | Worker Hono (`/api/chain`) et workflow n8n à 17 nœuds |

## 4. Reproductibilité

```sh
bun install
bun run typecheck
bun run test
bun run build
bun run livrables
```

Les livrables sont produits depuis le moteur, pas saisis à la main. Le
[`MANIFESTE.txt`](../livrables/MANIFESTE.txt) enregistre l’identifiant de run, la source
et la taille de chaque fichier.

## 5. Écarts assumés

- **Aucun système officiel connecté** : PortNet, ADII, CPNP et ONSSA sont cités comme
  référentiels pédagogiques, pas comme services intégrés.
- **Aucune DUM déposée** : la fiche douanière est préparatoire et soumise à revue experte.
- **Aucun paiement ni contrat d’assurance** : les instruments sont recommandés, pas souscrits.
- **Données de marché publiques** : elles donnent des ordres de grandeur, pas une vérité
  comptable ; les données de l’opération sont fictives.
- **Gains de temps** : estimés dans la chaîne, non mesurés sur un système de production.
