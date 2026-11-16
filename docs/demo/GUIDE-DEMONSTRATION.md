# Guide de démonstration — chaîne IA import-export Argania

Ce guide sert à présenter le projet en 6 minutes, sans préparation : ce qu'il faut
ouvrir, ce qu'il faut cliquer, les chiffres attendus et ce que chaque écran démontre.
Il complète le support [`presentation/index.html`](../presentation/index.html) (24 diapositives,
imprimable en PDF A4 paysage) et l'étude de marché
[`etude-marche/ETUDE-MARCHE.md`](../etude-marche/ETUDE-MARCHE.md), qui justifie les
choix de transport, d'assurance et de paiement.

## 1. Prérequis

- Node.js 20+ (testé avec Node 24) et npm.
- Un navigateur récent.
- Aucune clé, aucun compte, aucun service externe : tout tourne en local.

## 2. Lancer le projet

```sh
npm install
npm run dev      # http://localhost:5305
npm run build    # dist/client + dist/creative_agency/index.js
npm run typecheck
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

## 7. Questions fréquentes du jury

**Les données sont-elles réelles ?**
Non. Tout est estimatif et fictif : prix, cotations, délais, notes de partenaires,
taux de change, coûts. Le README et chaque livrable le rappellent.

**Où est l'IA, puisque les calculs sont déterministes ?**
L'IA rédige les synthèses, propose des champs et classe les incidents, sur des
données bornées. Les scores, conversions, arbitrages et contrôles sont des règles
versionnées : c'est ce qui rend les livrables auditables.

**Pourquoi le routier plutôt que le maritime ou l'aérien ?**
Parce que le délai contractuel est de 8 jours : le routier groupé le tient pour
2 501,70 EUR. L'aérien coûte environ 1 600 EUR de plus pour 5 jours gagnés, et le
maritime économise 400 EUR mais ajoute 10 à 17 jours et deux ruptures de charge.
L'aérien reste réservé au réassort d'urgence. Détail des calculs :
[`etude-marche/ETUDE-MARCHE.md`](../etude-marche/ETUDE-MARCHE.md).

**Pourquoi assurer à 0,35 % et payer par crédit documentaire ?**
Parce que la responsabilité du transporteur plafonne à 8,33 DTS/kg, soit environ
18 % de la marchandise : 23 500 EUR resteraient à charge en cas de perte totale,
contre 100,80 EUR de prime. Le crédit documentaire confirmé coûte 72 EUR, soit
0,36 % de l'exposition de 20 160 EUR : un engagement de banque pour 28,80 EUR de
plus qu'une remise documentaire.

**Pourquoi deux positions tarifaires ?**
Parce que le produit est une huile végétale présentée en cosmétique : la frontière
entre 1515 90 90 et 3304 99 00 ne peut pas être tranchée par un modèle. Le dossier
laisse le champ « à valider » et signale l'impact fiscal.

**Les chiffres de marché sont-ils vérifiables ?**
Oui, chaque donnée de l'étude est suivie de sa source et de son année (Morocco
Foodex, Import Promotion Desk, LesEco, Mordor, Médias24). En revanche, les coûts
aérien et maritime sont des **estimations internes**, non cotées : seules les deux
cotations routières sont des données du jeu de test.

**Le workflow peut-il déposer une déclaration ou payer ?**
Non. Il prépare, contrôle et chiffre. Aucune DUM, aucun paiement, aucun contrat
d'assurance n'est exécuté ; c'est une limite assumée du projet.

**Pourquoi certains PDF sont-ils des impressions ?**
L1 et L3 disposent d'un vrai DOCX. Les autres livrables sont des tableaux ou des
tableaux de bord : le PDF s'obtient par l'impression du navigateur, ce qui évite une
seconde mise en page divergente.

**Comment ajouter une autre opération ?**
Le jeu de données est isolé dans `src/lib/dataset.ts` ; les règles dans
`src/lib/engine.ts`. Dupliquer l'opération, changer l'identifiant et les entrées :
les sept livrables se régénèrent sans modifier le code des pages.

## 8. Captures d'écran

Les images du dossier sont dans `docs/captures/` :

| Fichier | Écran |
| --- | --- |
| `01-cockpit.png` | Cockpit complet, vue nominale |
| `02-sourcing.png` | L0, critères, matrice scorée, note de marché |
| `03-conformite.png` | L1, fiche technique et obligations sourcées |
| `04-douane.png` | L3, valeur en douane et contrôles |
| `05-performance.png` | L6, KPI, écart budget, coûts par ligne |
| `06-dossier.png` | Dossier, rapport et indicateurs |

Elles ont été prises sur le jeu nominal, en 1440 px de large. Le badge Freebuff
visible en haut à gauche appartient à la fenêtre de prévisualisation, pas à
l'application.

## 9. Vidéo de démonstration

`docs/video/chaine-ia-import-export.mp4` — 5 min 22, voix féminine de synthèse
normalisée, sous-titres dans `docs/video/sous-titres.srt`. Aucune capture
d'écran : quinze séquences typographiques animées.

| Temps | Séquence | Message à retenir |
| --- | --- | --- |
| 00:00 | Accroche | douze cents flacons, sept métiers |
| 00:19 | Le coût du désordre | 16 h, 6 % d'erreurs, 0 contrôle |
| 00:42 | L'étude de marché | 526 t exportées, 37 % pour la France, 19 €/kg en vrac |
| 01:09 | L'opération | 28 800 €, 2 331 kg, 7 livrables |
| 01:31 | La règle du jeu | règles / IA bornée / humain |
| 01:53 | Les sept étapes | une chaîne, sept valeurs clés |
| 02:15 | L0 sourcing | 93,5 / 84,1 / 62,7 |
| 02:35 | L1 et L3 | 312 480 MAD, 12/16 champs |
| 02:57 | L2 et L4 | −117 €, 17,8 h de retard |
| 03:16 | Les trois arbitrages | routier 2 502 €, assurance 101 €, LC 72 € |
| 03:47 | L5 et L6 | 50,2 % de marge, 81,3 % couvert |
| 04:08 | Le garde-fou | 110 % → blocage |
| 04:30 | L'automatisation | 17 nœuds, 7 garde-fous |
| 04:50 | La preuve | 18 règles, 26 entrées, < 1 s |
| 05:04 | Conclusion | des règles, une IA bornée, un humain |

Utilisation : en ouverture de soutenance ou en secours si la démonstration en
direct échoue. À annoncer : voix de synthèse, séquences animées (pas une capture
d'usage), données estimatives.

## 10. Limites à annoncer en soutenance

- Aucune connexion aux systèmes officiels (PortNet, ADII, CPNP, ONSSA).
- Sources réglementaires à re-télécharger et dater avant tout dépôt réel.
- Espèce tarifaire, valeur en douane et base de taxation soumises à un expert.
- Gain de temps et taux d'erreur estimés, non instrumentés.
- Les images de `public/images/` proviennent du gabarit d'origine et ne sont pas
  utilisées par l'application.
