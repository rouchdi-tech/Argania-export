# Dossier produit — Huile d'argan cosmétique bio

**Produit** · Huile d'argan cosmétique bio — flacon verre ambré 100 ml
**Référence** · EXP-2026-014 (Argania Cosmétique SARL, Casablanca)
**Acheteur** · Botanique & Co — Lyon, France

## 1. Identité du produit

| Champ | Valeur |
| --- | --- |
| Dénomination | Huile d'argan cosmétique bio |
| INCI | `ARGANIA SPINOSA KERNEL OIL` |
| Catégorie | Huile végétale fixe, grade cosmétique |
| Origine | Maroc — coopérative partenaire d'Essaouira |
| Procédé | Pressage à froid, filtration, conditionnement en flacon |
| Bio | oui (certification bio à confirmer selon le référentiel de l'acheteur) |
| Couleur | Jaune doré à ambré |
| Odeur | Caractéristique, légère, de noisette |
| Densité | ≈ 0,91 g/ml à 20 °C |
| Indice de peroxyde | < 10 meq O₂/kg |
| Acidité libre | < 2 % (en acide oléique) |
| Insaponifiables | ≥ 1 % |
| Vitamine E (tocophérols) | ≥ 600 mg/kg |
| PAO (période après ouverture) | 12 mois |
| Conservation | À l'abri de la lumière et de la chaleur, flacon fermé |

## 2. Conditionnement unitaire

| Élément | Spécification |
| --- | --- |
| Flacon | Verre ambré (protection UV), 100 ml, col 18 mm, corps cylindrique, épaule arrondie, fond plat |
| Bouchon | Compte-gouttes 18 mm : pipette verre, tétine nitrile, capuchon noir |
| Étiquette | 60 × 40 mm, papier couché mat, quadri + vernis sélectif, adhésif permanent |
| Masse nette unitaire | ≈ 0,30 kg (flacon + huile + bouchon) |
| Volume unitaire | ≈ 0,00018 m³ |
| Code lot | Imprimé sur l'étiquette + sur le carton (traçabilité L1) |

## 3. Conditionnement d'expédition

| Élément | Spécification |
| --- | --- |
| Carton | Double cannelure, alvéoles carton, 12 flacons par carton, 320 × 220 × 200 mm |
| Masse brute par carton | ≈ 4,0 kg |
| Palette | Bois 1200 × 800 mm, traitement NIMP-15, 20 cartons par palette |
| Chargement | 5 palettes · 100 cartons · 1 200 flacons |
| Masse brute totale | 500 kg (net 360 kg) |
| Volume total | 7 m³ |
| Filmage | Film étirable + cornières d'angle |

## 4. Nomenclature (BOM)

**`NOMENCLATURE.xlsx`** — classeur de nomenclature en trois feuilles :

| Feuille | Contenu |
| --- | --- |
| `Nomenclature` | Douze lignes typées (niveau, code, spécification, matière, quantités, PU, total, fournisseur, étape) et la ligne de total |
| `Synthèse par niveau` | Coût par niveau, coût par flacon, part du coût, nombre de lignes et contrôle de réconciliation |
| `Identité produit` | Référence, INCI, conditionnements, quantités, prix, Incoterm et avertissement |

`NOMENCLATURE.csv` reste la source des lignes ; le classeur en est dérivé :

```bash
node --experimental-strip-types scripts/gen-nomenclature.ts
```

Chaque ligne se réconcilie : quantité totale × prix unitaire = total. Le poste
FAB-01, forfaitaire (main-d'œuvre, contrôle, amortissement), porte pour cela
6,50375 EUR/flacon — arrondi à 6,50 dans le tableau ci-dessous ; à 6,50 pile, la
ligne donnerait 7 800,00 EUR au lieu de 7 804,50 EUR. La CI régénère le classeur
et échoue si une ligne, un niveau ou le total ne réconcilie plus.

Synthèse par niveau :

| Niveau | Désignation | Coût pour 1 200 flacons (EUR) | Coût par flacon (EUR) |
| --- | --- | ---: | ---: |
| 1 | Composants du flacon fini (flacon, bouchon, étiquette, huile) | 2 988,00 | 2,49 |
| 2 | Emballage d'expédition (carton, calage, palette, film, étiquetage, fiche lot, consommables) | 247,50 | 0,21 |
| 3 | Conditionnement, contrôle qualité et frais de structure | 7 804,50 | 6,50 |
| **Total coût de revient** | | **11 040,00** | **9,20** |

Note : les prix unitaires sont des ordres de grandeur à confirmer par devis
fournisseurs. Le total (11 040,00 EUR) correspond exactement au coût de revient
du dossier L6 (9,20 EUR/flacon × 1 200 flacons).

Cohérence avec le dossier L6 : coût de revient ≈ 9,20 EUR/flacon + logistique
2,75 EUR/flacon = 11,95 EUR/flacon ; prix de vente 24,00 EUR/flacon ; marge
nette 14 459,80 EUR (50,2 %).

## 5. Réglementation et étiquetage

| Sujet | Exigence |
| --- | --- |
| Cosmétique UE | Règlement (CE) n° 1223/2009 — notification CPNP, dossier d'information produit (DIP), évaluation de sécurité |
| Étiquetage | INCI, nom commercial, adresse du responsable, contenu nominal, PAO, lot, précautions d'emploi |
| Origine Maroc | Certificat d'origine EUR.1 pour l'accord d'association UE-Maroc (préférence tarifaire) |
| Bio | Certificat bio et attestation de conformité selon le référentiel retenu par l'acheteur |
| Transport | UN non applicable (huile végétale non dangereuse), déclaration de marchandise, fiche de données de sécurité si requise |
| Emballage bois | NIMP-15 (traitement thermique, marquage) pour les palettes |
| Traçabilité | Code lot par flacon et par carton, journal des événements (L7) |

## 6. Visuels (photographies réelles)

Les images ci-dessous sont des photographies réelles du produit et de son
conditionnement, extraites du dossier `argania.docx` (étiquettes Argania /
Botanique & Co, référence EXP-2026-014). Elles remplacent les illustrations
IA précédentes ; les visuels IA non repris ont été supprimés.
Voir `images/prompts.md` pour la source et la correspondance.

| Fichier | Description |
| --- | --- |
| `images/01-flacon-hero.png` | Flacon ambré 100 ml au centre, carreau de zellige, terracotta et argan |
| `images/03-rituel-argan.png` | Présentation produit : flacons, coffrets, zellige, noix d'argan |
| `images/05-palette-expedition.png` | Palette filmée d'expédition : cartons Argania / Botanique & Co, palette EUR |

![Flacon hero](images/01-flacon-hero.png)
![Rituel argan](images/03-rituel-argan.png)
![Palette expédition](images/05-palette-expedition.png)

## 7. Données de l'opération EXP-2026-014

| Champ | Valeur |
| --- | --- |
| Quantité | 1 200 flacons · 100 cartons · 5 palettes |
| Prix de vente | 24,00 EUR/flacon · 28 800,00 EUR |
| Incoterm | FCA Casablanca (Aïn Sebaâ) — Incoterms® 2020 |
| Destination | Lyon, France |
| Transport | Maritime, départ 2026-11-02, ETA 2026-11-09 |
| Paiement | 30 % à la commande · 70 % crédit documentaire irrévocable confirmé à vue |
| Taux de change | 1 EUR = 10,85 MAD |

## 8. Visuels

Les visuels sont des photographies réelles issues de `argania.docx` ; ils ne
sont pas régénérables par le script Pollinations. Pour les mettre à jour,
remplacer les fichiers dans `images/` en conservant les noms.
