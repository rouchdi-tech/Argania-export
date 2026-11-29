# Parcours jury — une page

Feuillet à imprimer. La table de contrôle détaillée, avec les écarts assumés, est dans
[`README.md`](README.md) ; les fichiers sont dans [`docs/livrables/`](../livrables/).

> **Données fictives.** Aucun système officiel (PortNet, ADII, CPNP, ONSSA) n'est connecté.
> Aucune déclaration n'est déposée, aucun paiement ni contrat d'assurance n'est exécuté.

## Le cas

Argania Cosmétique SARL · opération `EXP-2026-014` · 1 200 flacons d'huile d'argan bio ·
FCA Casablanca (Aïn Sebaâ) → Lyon · 100 cartons, 5 palettes, 500 kg brut.

## Les sept étapes et leur livrable

| Étape | Métier | Livrable | Statut nominal |
| --- | --- | --- | --- |
| L0 | Sourcing | Matrice scorée, note de marché | `valide` |
| L1 | Conformité | Fiche réglementaire sourcée | `à valider` |
| L2 | Transport | Comparateur de cotations | `valide` |
| L3 | Douane | Fiche préparatoire (espèce, valeur, origine) | `à valider` |
| L4 | Suivi | Journal d'événements, alertes | `valide` |
| L5 | Financement | Registre de risques, choix du paiement | `valide` |
| L6 | Performance | Tableau de bord des coûts | `valide` |

## Les neuf pièces

| # | Pièce | Où |
| --- | --- | --- |
| 1 | Rapport professionnel | `01_RAPPORT_PROFESSIONNEL.pdf` · `.docx` |
| 2 | Cartographie et flux | `02_CARTOGRAPHIE_7_ETAPES.pdf` · `.docx` |
| 3 | Fiches techniques L0–L6 | `03_FICHES_TECHNIQUES_AUTOMATISATION.xlsx` |
| 4 | Sept livrables métier (13 fichiers) | `04_LIVRABLES/` |
| 5 | Jeux de données et dictionnaire | `05_DATASETS_ENTREE.xlsx` |
| 6 | Prompts, règles, workflow | `06_PROMPTS_REGLES_WORKFLOW.xlsx` |
| 7 | Captures et journaux | `07_PREUVES_CAPTURES_JOURNAUX.docx` |
| 8 | Vidéo de démonstration | [`../video/chaine-ia-export.mp4`](../video/chaine-ia-export.mp4) |
| 9 | Benchmark manuel / automatisé | `09_BENCHMARK_MANUEL_AUTOMATISE.xlsx` |

## Les trois commandes à montrer

```sh
bun run dev        # cockpit sur http://localhost:5305
bun run test       # moteur, orchestration, Worker, snapshots
bun run livrables  # régénère huit pièces et le manifeste
```

Contrôles de cohérence ajoutés à la CI : `python scripts/check-docs.py`,
`python scripts/check-metadata.py`, `python scripts/check-claims.py`,
`python scripts/check-chiffres.py`.

## Les cinq chiffres à annoncer

| Chiffre | Valeur | Preuve |
| --- | --- | --- |
| Étapes / livrables métier | 7 / 7 | `04_LIVRABLES/`, 13 fichiers natifs |
| Règles versionnées | 18, dont 5 bloquantes | `src/lib/dataset.ts` |
| Prompts bornés | 7 (`PR-L0` … `PR-L6`) | `06_PROMPTS_REGLES_WORKFLOW.xlsx` |
| Journal d'exécution | 26 entrées | `07_JOURNAL_nominal.xlsx` |
| Workflow n8n | 17 nœuds, 7 garde-fous | `docs/workflow/n8n/argania-export-7-etapes.json` |

## Trois pièges à ne pas déclencher

1. **Ne pas dire « déclaration déposée »** : la fiche douanière est préparatoire et soumise à revue.
2. **Ne pas dire « IA qui calcule »** : le modèle rédige et extrait ; les montants viennent du moteur.
3. **Ne pas promettre un gain mesuré en production** : les 16 h → 2,1 h sont une estimation déclarée.
