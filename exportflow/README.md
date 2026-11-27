# ExportFlow AI — Maroc & International

Application web de démonstration pour préparer une exportation marocaine : **choix d’Incoterm 2020 justifié**,
**chaîne documentaire en 7 étapes (L0 à L6)**, **référentiels ADIL · OMD · OMC** et **traçabilité horodatée**.
Aucun build, aucune dépendance, aucun appel réseau : `index.html` s’ouvre tel quel.

## Lancer

```sh
python -m http.server 8099 --directory exportflow
# puis http://localhost:8099
```

Ou ouvrir `exportflow/index.html` dans un navigateur moderne.

## Parcours de démonstration (5 minutes)

1. **Saisie** — le cas fil rouge *Argania Cosmétique SARL* est préchargé (`EXP-MA-2026-001`, huile d’argan
   cosmétique bio, 28 800 EUR, 500 kg brut, 7 m³, maritime, France).
2. **Incoterms 2020** — comparer les 11 Incoterms, lire la recommandation, la matrice des responsabilités,
   la décomposition des coûts et la liste dynamique des pièces.
3. **Référentiels** — filtrer par source (ADIL / OMD / OMC) et par pilier (juridique, économique, environnemental).
4. **Chaîne & livrables** — ouvrir L0…L6, corriger une entrée, valider un livrable, exporter en JSON/CSV/PDF.
5. **Journal & exports** — vérifier l’horodatage de chaque calcul, validation et export.
6. **Cas perturbé** — basculer en haut à droite : SH incomplet, FOB imposé en aérien, poids inversés,
   preuve d’origine absente. Les livrables concernés passent en **bloqué**, la recommandation change.

## Ce que calcule le moteur

Tout est déterministe (`js/engine.js`) : même saisie ⇒ même résultat. L’interface ne calcule aucun score.

| Axe | Règle |
| --- | --- |
| Poids taxable | `max(poids brut ; volume × 333 kg/m³)`, et 167 kg/m³ en aérien |
| Coûts | 9 postes : pré-acheminement, formalités, terminal, fret, assurance, acheminement, déchargement, dédouanement, droits |
| Coût exportateur | Somme des postes payés selon l’Incoterm (EXW → DDP) |
| Score global | 30 % coût · 30 % risque · 30 % adéquation · 10 % conformité modale |
| Compatibilité | `FAS`, `FOB`, `CFR`, `CIF` sont maritimes : alerte bloquante hors maritime |
| Documents | Règles par Incoterm, mode, famille produit et préférence d’origine |
| Anomalies | 13 règles (`A-SH`, `A-POIDS`, `A-MODE`, `A-ORIG`, `A-PAIEMENT`, `A-CO2`…) avec sévérité et étape |
| CO₂e | `poids taxable × distance × facteur du mode` (16 à 602 g/t·km) |

Les 7 livrables sont générés à partir des mêmes chiffres : sourcing scoré, obligations sourcées, comparateur
transport, fiche douanière à 16 champs, journal d’événements, matrice de risques et consolidation budgétaire.

## Architecture

```
exportflow/
├── index.html          # coquille, navigation, zones de rendu
├── styles.css          # charte bleu royal / ardoise, responsive, impression A4
├── js/data.js          # dictionnaire de champs, 11 Incoterms, 9 fiches référentiels, 2 scénarios
├── js/engine.js        # coûts, scores, anomalies, 7 livrables, indicateurs
├── js/exporters.js     # JSON, CSV (BOM Excel), vue d’impression
├── js/app.js           # rendu, état, validation humaine, journal
└── README.md
```

## Garde-fous

- **Simulation pédagogique** : aucun système officiel (ADII/PortNet, OMD, OMC) n’est connecté.
- **Aucun dépôt officiel** : la fiche douanière est préparatoire, aucune DUM n’est transmise.
- **Aucune exécution** : pas de paiement, pas de crédit documentaire, pas de contrat d’assurance.
- **Référentiels simulés** : les 9 fiches modélisent des points de contrôle ; toute démarche réelle exige une
  vérification experte et les sources officielles.
- **Données fictives** : prix, taux de change (1 EUR = 10,85 MAD = 1,08 USD), distances et droits sont estimatifs.

## Tests et vérifications

```sh
npm run test:exportflow   # 12 tests node:test sur le moteur et les exporteurs
```

La suite couvre les deux scénarios (recommandation, coûts, CO₂e, anomalies, statuts), la règle modale
(FAS/FOB/CFR/CIF bloqués hors maritime), la cohérence des 11 Incoterms, la pureté du moteur, les pièces
adaptées au mode, les CSV (BOM, séparateur, échappement) et les JSON (livrable, dossier complet), ainsi
que le HTML d’impression et son échappement.

Vérifications manuelles effectuées : 5 vues dans le navigateur sans erreur console, validation d’un
livrable, filtres du journal, **exports JSON/CSV capturés** (noms de fichiers, BOM `EF BB BF`, 7 livrables,
11 Incoterms, 9 référentiels) et **PDF réel** généré avec Edge headless en A4 : dossier complet 9 pages,
livrable L2 3 pages, en-tête, titres et garde-fous présents. Aucun test de bout en bout automatisé du navigateur.
