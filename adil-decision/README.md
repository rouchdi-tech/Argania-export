# ADIL Décision — cockpit du circuit export

Application de démonstration, **inspirée des procédures de dédouanement de l’ADII** (circuits vert, orange et rouge),
pour aider les acteurs d’un circuit export à décider vite : quelle pièce manque, quel risque bloque, qui doit agir
et sous quel délai. Moteur déterministe, interface statique sans build ni dépendance.

> **Démonstrateur pédagogique non officiel.** Aucune connexion à l’ADII, à PortNet ou à BADR. Aucune DUM n’est
> déposée, aucune quittance ni mainlevée réelle n’est émise, aucun paiement n’est exécuté.

## Lancer

```sh
python -m http.server 8098 --directory adil-decision
# puis http://localhost:8098
```

Ou ouvrir `adil-decision/index.html` dans un navigateur moderne.

## Le principe

Un dossier export entre (`ID-DOSSIER`, produit, SH, valeur, préférence, pièces). Le moteur :

1. **vérifie 12 pièces** et 4 contrôles (origine, valeur, agrément transporteur, étiquetage) ;
2. **calcule un score de risque** à partir de contributions explicites ;
3. **oriente le circuit** — vert, orange ou rouge — selon des règles bloquantes ;
4. **produit une décision** (mainlevée, contrôle documentaire, visite physique), un délai et un frais simulés ;
5. **répartit les actions** entre exportateur, déclarant, transitaire et bureau ADIL ;
6. **horodate** chaque étape et chaque modification dans un journal.

Modifier une pièce ou un contrôle recalcule instantanément le circuit et la décision.

## Les trois dossiers de démonstration

| Dossier | Cas | Circuit attendu | Décision |
| --- | --- | --- | --- |
| `EXP-MA-2026-014` | Cosmétique bio, France, dossier complet | **Vert** · risque 10 · complétude 100 % | Mainlevée automatique, 2 h |
| `EXP-MA-2026-015` | Huile d’olive, Sénégal, certificat sanitaire expiré et assurance absente | **Orange** · risque 50 · complétude 80 % | Contrôle documentaire, 12 h |
| `EXP-MA-2026-016` | Cèdre de l’Atlas, Chine, SH incomplet, CITES absent, valeur sous-évaluée, visite programmée | **Rouge** · risque 100 · complétude 62,5 % | Visite physique, 48 h |

Les dépôts sont horodatés relativement à l’heure courante (il y a 90, 60 et 30 minutes) et recalés toutes les 60 secondes,
ainsi qu’au retour sur l’onglet : un cockpit laissé ouvert plusieurs heures n’affiche jamais une échéance dépassée.

## Circuits et décisions

| Circuit | Déclenchement | Décision | SLA | Frais simulés |
| --- | --- | --- | --- | --- |
| **Vert** | Toutes les pièces requises fournies, aucun contrôle en alerte, risque < 30 | Mainlevée automatique | 2 h | 250 MAD |
| **Orange** | Règle majeure déclenchée (pièce manquante ou expirée, valeur, origine, agrément, étiquetage), contrôle documentaire, risque ≥ 30 | Contrôle documentaire | 12 h | 650 MAD |
| **Rouge** | Pièce critique manquante, CITES absent, SH < 6 chiffres, écart de valeur > 30 %, visite physique, risque ≥ 65 | Visite physique et expertise | 48 h | 1 500 MAD |

## Les 12 règles

| Règle | Contrôle | Effet |
| --- | --- | --- |
| `RG-ADIL-01` | Pièce critique manquante (facture, colisage, DUM, transport, CITES) | Circuit rouge |
| `RG-ADIL-02` | Pièce expirée | Régularisation (orange) ; une pièce critique expirée suit `RG-ADIL-01` |
| `RG-ADIL-03` | Espèce tarifaire < 6 chiffres | Blocage |
| `RG-ADIL-04` | Écart valeur / référence > 20 % | Justification exigée (orange) ; > 30 % : blocage |
| `RG-ADIL-05` | Préférence sans preuve d’origine | Contrôle |
| `RG-ADIL-06` | Marchandise sensible sans permis CITES | Blocage |
| `RG-ADIL-07` | Transporteur non agréé | Contrôle |
| `RG-ADIL-08` | Visite physique programmée | Circuit rouge |
| `RG-ADIL-09` | Document conditionnel manquant | Circuit orange |
| `RG-ADIL-10` | Dossier complet | Mainlevée automatique |
| `RG-ADIL-11` | Contrôle `valueCoherent` en alerte (valeur incohérente) | Justification de la valeur |
| `RG-ADIL-12` | Contrôle `labelingOk` en alerte (étiquetage non conforme) | Régularisation de l’étiquetage |

## Sévérité et arbitrage

La colonne « sévérité » du catalogue n’est pas décorative : le circuit se calcule sur le plus haut niveau atteint.

| Niveau | Source | Effet |
| --- | --- | --- |
| 2 — rouge | règle **bloquante** déclenchée | visite physique, mainlevée suspendue |
| 1 — orange | règle **majeure** déclenchée | contrôle documentaire |
| 0 — vert | règles **informatives** seules | mainlevée automatique |

Deux seuils gradués s’ajoutent au même niveau, parce qu’ils ne sont pas des règles binaires : le score de risque
(≥ 30 → orange, ≥ 65 → rouge) et l’écart de valeur (> 30 % → rouge). Une règle majeure peut donc être portée en rouge
par le score sans changer de sévérité. Les listes de blocages et de motifs ne servent plus qu’à **expliquer** la
décision : elles ne l’arbitrent plus.

## Écrans

- **Cockpit décision** : circuit, décision, motifs, score, complétude, actions du rôle sélectionné, chaîne en 6 étapes.
- **Circuit & contrôles** : matrice documentaire éditable, contrôles, décomposition du risque, règles déclenchées, horodatage.
- **File d’attente** : trois dossiers triés par risque, répartition des circuits, export CSV.
- **Référentiel & journal** : six procédures structurantes, catalogue des règles, exports et journal horodaté.

Le sélecteur d’acteur en haut change le périmètre d’actions : exportateur, déclarant, transitaire ou agent ADIL.

## Architecture

```
adil-decision/
├── index.html
├── styles.css            # charte institutionnelle, responsive, impression A4
├── js/data.js            # acteurs, circuits, 12 pièces, 12 règles, 3 dossiers, procédures
├── js/engine.js          # score, circuit, décision, actions, étapes, règles, horodatage
├── js/exporters.js       # JSON, CSV documentaire, CSV de file, bulletin imprimable
├── js/app.js             # rendu, sélection acteur/dossier, édition, journal
├── js/storage.js         # persistance locale validée (pièces, contrôles, journal)
├── tests/engine.test.js  # 17 tests moteur, exports et bulletin
└── tests/storage.test.js # 5 tests de persistance
```

## Persistance locale

Les modifications survivent à un rechargement via `localStorage` (clé `adil-decision:etat:v1`) :

- statuts des 12 pièces et des 4 contrôles, pour les trois dossiers ;
- dossier courant et journal (200 entrées maximum) ;
- les dépôts ne sont **pas** enregistrés : ils restent relatifs à l’heure courante, comme les échéances.

Deux remises à zéro : **Réinitialiser le dossier** (vue Circuit & contrôles, restaure un seul dossier) et
**Réinitialiser la démonstration** (vue Référentiel & journal, restaure les trois dossiers, efface le journal et la
sauvegarde, après confirmation). Si le stockage est bloqué ou plein, l’application continue sans persistance et affiche un bandeau d’avertissement ; la modification reste disponible pour la session en cours.

**Synchronisation inter-onglets** : une modification effectuée dans un onglet (pièce, contrôle, dossier courant, journal) est propagée aux autres onglets ouverts via l’événement `storage`, qui rechargent l’état validé et recalculent la décision.

## Exports

- `EXP-MA-2026-014_decision.json` : dossier, synthèse, pièces, actions, règles, journal.
- `EXP-MA-2026-014_documents.csv` : matrice documentaire et actions.
- `ADIL_decision_file.csv` : file d’attente complète.
- **Bulletin PDF** : impression navigateur A4, avec motifs, règles déclenchées, pièces, actions et visa simulé.

## Tests

```sh
bun run test:demos   # les 22 tests de ce démonstrateur
```

22 tests couvrent les trois circuits, les scores et complétudes, les règles déclenchées, l’arbitrage par sévérité,
les actions par acteur, la bascule orange → vert après régularisation, les blocages SH/valeur/CITES, les deux contrôles
valeur/étiquetage, l’ancrage et le recalage des échéances, la pureté du moteur, les CSV, le JSON et le bulletin imprimé
(échappement compris), ainsi que la persistance locale : aller-retour, données invalides ignorées, stockage
indisponible, plafond du journal et signalisation d’échec d’écriture.

## Limites

- Le journal garde les **heures réelles** des actions, alors que les dépôts de démonstration sont recalés en continu :
  une entrée peut donc être plus ancienne que le dépôt affiché. L’écart est signalé dans la vue Référentiel & journal.

- Seuils, frais, délais et circuits sont **simulés** pour la démonstration ; ils ne reproduisent pas une instruction douanière.
- Les procédures citées sont des repères pédagogiques, pas un texte réglementaire opposable.
- Aucun test navigateur de bout en bout automatisé ; le rendu est contrôlé manuellement.
