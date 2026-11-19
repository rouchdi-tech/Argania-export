# Dossier d'export — EXP-2026-014

**Livrable PDF** · [`DOSSIER-EXPORT-Argania.pdf`](DOSSIER-EXPORT-Argania.pdf)
**Opération** · Argania Cosmétique SARL — Casablanca → Lyon (Botanique & Co)
**Produit** · Huile d'argan cosmétique bio · 1 200 flacons · 28 800 EUR · FCA Casablanca
**Auteur** · AYMANE ROUCHDI — Apogée 24010384 — ENCG SETTAT

Dossier de **21 pages**, construit comme un catalogue de valeur. Le dossier regroupe, dans un seul PDF paginé :

1. la **fiche de l'opération** (exportateur, acheteur, produit, poids, valeurs, Incoterm, paiement) ;
2. la **chaîne documentaire en 11 étapes** (action · documents · responsables) ;
3. le **détail des étapes** avec les points de vigilance ;
4. le **récapitulatif documentaire** (qui émet quoi, à quelle étape, pour qui) ;
5. les **annexes** : DUM, facture, lettre de voiture (CMR), liste de colisage et certificat sanitaire ONSSA ;
6. l'**avertissement** sur la portée du document.

## Les 11 étapes

| N° | Étape | Documents | Responsables |
| --- | --- | --- | --- |
| 1 | Confirmer la commande et la facture proforma | Facture proforma | Exportateur, acheteur |
| 2 | Domicilier l'opération et obtenir le titre d'exportation | Engagement de change | Exportateur, banque |
| 3 | Produire, contrôler et faire analyser le lot | Certificat d'analyse, FDS | Exportateur, laboratoire |
| 4 | Obtenir le certificat bio du lot | Certificat bio | Organisme certificateur |
| 5 | Réunir les pièces de conformité cosmétique UE | CPNP, DIP, CPSR | Personne responsable UE |
| 6 | Emballer, palettiser et peser | Liste de colisage, NIMP-15 | Exportateur |
| 7 | Émettre la facture et souscrire l'assurance | Facture, assurance | Exportateur, assureur |
| 8 | Déposer la DUM et demander l'EUR.1 | DUM, EUR.1 | Déclarant, douane |
| 9 | Remettre la marchandise au transporteur | Titre de transport | Transporteur |
| 10 | Envoyer les originaux à l'acheteur | Dossier complet | Exportateur |
| 11 | Suivre le paiement et le rapatriement des devises | Engagement de change | Exportateur, banque |

## Annexes

Les cinq annexes sont des **modèles remplis avec les données de l'opération**
(Argania Cosmétique, Botanique & Co, 1 200 flacons, 28 800 EUR, FCA Casablanca),
produits par `scripts/gen-annexes-export.py`.

| Fichier | Document | Données | Étape |
| --- | --- | --- | --- |
| `annexes/01-DUM-declaration-douane.png` | Déclaration Unique de Marchandises (DUM) | Argania → Botanique & Co · 28 800 EUR · 2 331 kg taxables | 8 |
| `annexes/02-facture.png` | Facture commerciale | n° EXP-2026-014 · 1 200 × 24,00 EUR = 28 800 EUR · TVA 0 % | 7 |
| `annexes/03-cmr-lettre-de-voiture.png` | Lettre de voiture (CMR) | CMR-2026-014 · Casablanca → Lyon · Atlas Freight · 5 palettes | 9 |
| `annexes/04-liste-de-colisage.png` | Liste de colisage | 1 200 flacons · 100 cartons · 360 kg net / 500 kg brut · 7 m³ | 6 |
| `annexes/05-certificat-onssa.png` | Certificat sanitaire ONSSA | ONSSA/CS/2026/014-AR · lot LOT-AR-2026-014 · analyses conformes · destination France | 3 et 4 |

## Regénérer le PDF

```sh
python -m pip install reportlab pymupdf
python scripts/gen-annexes-export.py   # regénère les 5 annexes
python scripts/gen-dossier-export.py   # reconstruit le PDF
```

Sortie : `docs/dossier-export/DOSSIER-EXPORT-Argania.pdf` (21 pages, A4).

> Données estimatives et fictives. Les documents en annexe sont des modèles
> d'illustration, pas des pièces officielles valides.
