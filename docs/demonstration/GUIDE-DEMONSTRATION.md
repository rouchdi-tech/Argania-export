# Guide de démonstration — chaîne IA export Argania

Ce guide sert à présenter le projet en 6 minutes, sans préparation : ce qu'il faut
ouvrir, ce qu'il faut cliquer, les chiffres attendus et ce que chaque écran démontre.
Il complète le support [`presentation/index.html`](../presentation/index.html) (25 diapositives,
imprimable en PDF au format du support, 16:10) et l'étude de marché
[`marche/ETUDE-MARCHE.md`](../marche/ETUDE-MARCHE.md), qui justifie les
choix de transport, d'assurance et de paiement.

## 1. Prérequis

- Node.js 20+ (testé avec Node 24) et bun — seul gestionnaire de paquets du
dépôt, comme en CI et dans le `Dockerfile`.
- Un navigateur récent.
- Aucune clé, aucun compte, aucun service externe : tout tourne en local.

## 2. Lancer le projet

```sh
bun install
bun run dev         # http://localhost:5305
bun run build       # dist/client + dist/argania_export/index.js
bun run typecheck   # TypeScript strict
bun run test        # moteur, orchestration, Worker, snapshots
bun run test:demos  # démonstrateurs adil-decision et exportflow (34 tests)
```

Le serveur démarre sur `http://localhost:5305`. La route `/` est le cockpit,
`/l0` à `/l6` les sept étapes, `/dossier` le dossier de livraison.

## 3. Parcours de démonstration (6 minutes)

| Temps | Écran | Ce qu'il faut montrer | Chiffre attendu |
| --- | --- | --- | --- |
| 0:00 | `/` Cockpit | Le cas, l'opération, les sept étapes et le journal d'exécution | 7/7 livrables, 26 entrées de journal |
| 0:45 | `/l0` Sourcing | Fiche technique, matrice scorée, décision humaine | P2 à 93,5/100, P1 retenu pour le pilote |
| 1:30 | `/l1` Conformité | Fiche sourcée, statuts, check-list, bouton DOCX | 7/8 obligations sourcées, 3/6 pièces |
| 2:15 | `/l2` Logistique | Comparateur harmonisé, arbitrage, Incoterm FCA | Atlas Freight 2 501,70 EUR, −4,5 % |
| 2:45 | `/l3` Douane | Contrôles, deux positions SH, export DOCX/JSON | 312 480 MAD, 12/16 champs |
| 3:30 | `/l4` Suivi | Journal horodaté, alertes, rapport de réception | retard 17,8 h, 3 alertes |
| 4:15 | `/l5` Financement | Matrice P×G, registre, choix du paiement | couverture 81,3 %, LC à 72 EUR |
| 5:00 | `/l6` Performance | Budget vs réalisé, KPI, plan d'action | marge 50,2 %, écart +1,2 % |
| 5:30 | `/dossier` | Rapport, cartographie, prompts, règles, exports | 18 règles, 7 prompts, exports JSON/MD |
| 5:50 | Rail gauche | Basculer sur **Perturbé** puis revenir sur `/l0` | score bloqué, poids à 110 % |

### Le geste à ne pas manquer

La bascule **Nominal / Perturbé** dans le rail relance toute la chaîne. C'est la
preuve de reproductibilité demandée par le cahier des charges : une entrée change,
les sept livrables, le journal et les anomalies sont recalculés au même identifiant
`EXP-2026-014`.

## 4. Chiffres du jeu nominal

| Indicateur | Valeur | Où le voir |
| --- | --- | --- |
| Valeur de l'opération | 28 800 EUR (1 200 × 24) | Cockpit, L0, L3 |
| Poids taxable | 2 331 kg (max(500 kg ; 7 m³ × 333)) | L2 |
| Offres comparées | 2 618,67 EUR vs 2 501,70 EUR | L2 |
| Écart transport | −116,97 EUR (−4,5 %) | L2 |
| Valeur en douane | 312 480 MAD (28 800 × 10,85) | L3 |
| Champs douaniers exploitables | 12/16 | L3 |
| Retard de livraison | 17,8 h (transit 8,1 j) | L4, cockpit |
| Couverture des risques | 81,3 % | L5 |
| Coûts logistiques et financiers | 3 300,20 EUR pour 3 262 EUR budgétés | L6 |
| Marge nette | 14 459,80 EUR (50,2 %) | L6 |
| Gain de temps estimé | 16 h → 2,1 h (−86,9 %) | L6 |

## 5. Ce que le jeu perturbé doit provoquer

| Entrée dégradée | Réaction attendue |
| --- | --- |
| Poids des critères = 110 % | L0 affiche « Score multicritère bloqué », aucun classement |
| Surcharge carburant Atlas à 9 % | L'écart tombe à 0,15 % → Maghreb Logistique retenu (délai) |
| Colisage 1 140 vs 1 200 facturés | L3 passe en « Contradictions bloquantes », 10/16 champs |
| EUR.1 absent | Contrôle en alerte, préférence tarifaire non invoquable |
| Doublon EVT-006 | Une occurrence conservée, anomalie mineure, alerte |
| Réception EVT-011 avant l'arrivée | Anomalie majeure de séquence |
| Paiement 60 j sans crédit documentaire | Risque d'impayé critique (20), couverture 75 % |
| Preuve de réception absente | Alerte majeure : rapport non opposable |
| Coût réel du fret = offre retenue | Écart budget recalculé automatiquement (+5,1 %) |

## 6. Exporter les preuves

| Fichier | Comment | Contenu |
| --- | --- | --- |
| XLSX | Bouton « Exporter XLSX » de chaque étape | Feuilles de calcul du livrable |
| DOCX | L1 et L3, bouton « Exporter DOCX » | Fiche réglementaire / douanière paginée, en-tête `EXP-2026-014` |
| CSV | Boutons « Exporter CSV » | Matrice, obligations, comparatif, événements, risques, budget |
| JSON | L3 et dossier | Dossier déclaratif, dossier complet, règles |
| PDF | Rail gauche « PDF » ou impression du navigateur | Mise en page imprimable de la page courante |
| Markdown | Dossier | Rapport complet et prompts structurés |

Le dossier (`/dossier`, section 10) regroupe aussi le journal complet, les anomalies
et le jeu de données exportable — les pièces à joindre au rendu.

## 7. Gestes de démonstration

- **Basculer Nominal / Perturbé, puis revenir sur `/l0`** : une entrée change, les
  sept livrables, le journal et les anomalies se recalculent au même identifiant
  `EXP-2026-014`.
- **Cliquer sur un livrable XLSX ou DOCX** : l'en-tête de chaque fichier porte
  `EXP-2026-014`.
- **Ouvrir le dossier `/dossier`** : rapports, cartographie, prompts, règles, journal
  complet.
- **Montrer L1 ou L3** : bouton DOCX, fiche paginée avec en-tête opération.

## 8. Captures d'écran

Les images du dossier sont dans `docs/images/` :

| Fichier | Écran |
| --- | --- |
| `01-cockpit.png` | Cockpit complet, vue nominale |
| `02-sourcing.png` | L0, critères, matrice scorée, note de marché |
| `03-conformite.png` | L1, fiche technique et obligations sourcées |
| `04-douane.png` | L3, valeur en douane et contrôles |
| `05-performance.png` | L6, KPI, écart budget, coûts par ligne |
| `06-dossier.png` | Dossier, rapport et indicateurs |

Elles ont été prises sur le jeu nominal, en 1440 px de large.

## 9. Vidéo de démonstration

`docs/video/chaine-ia-export.mp4` — 7 min 36, voix neuronale française,
musique douce, sous-titres dans `docs/video/sous-titres.srt`. Aucune capture
d'écran : vingt séquences typographiques habillées, sur cadrage fixe, reliées
par des fondus au noir, avec une ouverture « Bonjour » (portrait de l'auteur),
un « Merci, à bientôt » qui rappelle l'adresse du dépôt GitHub, puis dix
secondes de clôture animée « La suite » : la prochaine version s'écrit déjà,
portée par la montée musicale jusqu'au noir. La séquence « Les pièces du
dossier » montre les cinq annexes réelles (DUM, facture, CMR, colisage,
certificat ONSSA).

| Temps | Séquence | Message à retenir |
| --- | --- | --- |
| 00:00 | Bonjour | présentation de l'auteur, plan de la vidéo |
| 00:23 | Accroche | douze cents flacons, sept métiers |
| 00:41 | Le coût du désordre | 16 h, 6 % d'erreurs, 0 contrôle |
| 01:04 | L'étude de marché | 526 t exportées, 37 % pour la France, 19 €/kg en vrac |
| 01:30 | L'opération | 28 800 €, 2 331 kg, 7 livrables |
| 01:50 | La règle du jeu | règles / IA bornée / humain |
| 02:11 | Les sept étapes | une chaîne, sept valeurs clés |
| 02:31 | L0 sourcing | 93,5 / 84,1 / 62,7 |
| 02:51 | L1 et L3 | 312 480 MAD, 12/16 champs |
| 03:12 | L2 et L4 | −117 €, 17,8 h de retard |
| 03:29 | Les trois arbitrages | routier 2 502 €, assurance 100,80 €, LC 72 € |
| 04:00 | L5 et L6 | 50,2 % de marge, 81,3 % couvert |
| 04:19 | Le garde-fou | 110 % → blocage |
| 04:39 | L'automatisation | 17 nœuds, 7 garde-fous |
| 04:54 | La preuve | 18 règles, 26 entrées, < 1 s |
| 05:11 | Les pièces du dossier | DUM, facture, CMR, colisage, certificat ONSSA |
| 05:36 | Conclusion | des règles, une IA bornée, un humain |
| 05:53 | Documentation et dépôt | dossier, étude, guide, 25 diapositives |
| 06:16 | Amélioration continue | ce qui est stable, ce qu'on ajuste, ce qui vient |
| 06:53 | Merci | à bientôt, adresse du dépôt GitHub |
| 07:26 | La suite (animée) | la prochaine version s'écrit déjà, adresse du dépôt |

Utilisation : en ouverture de soutenance ou en secours si la démonstration en
direct échoue. À annoncer : voix de synthèse, séquences animées (pas une capture
d'usage), données estimatives.

