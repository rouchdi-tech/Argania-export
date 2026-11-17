# Import n8n — opération EXP-2026-014

Ce dossier regroupe tout ce qu'il faut pour installer ce workflow dans n8n et l'exécuter sur l'opération EXP-2026-014, sans écrire de code.

## Littérature incluse

| Fichier | Rôle |
| --- | --- |
| `argania-export-EXP-2026-014.json` | workflow n8n prêt à importer (sept étapes, sept garde-fous, validation humaine, e-mails) |
| `operation.json` | jeu de données de l'opération : identité, quantités, partenaires, coûts estimés |
| `datasets/comparateur-transport.json` | deux offres routières pour L2 (Atlas Freight, Maghreb Logistique) |
| `datasets/partenaires-sourcing.json` | trois partenaires pour L0 (prix, volume, notes) |
| `datasets/incidents-l4.json` | journal d'événements pour L4 (nominal + un doublon) |
| `datasets/douane-positions.json` | deux positions tarifaires pour L3 (HUILE, CREMA) |
| `datasets/tarifs-paiement.json` | trois instruments de paiement pour L5 |
| `datasets/regles-l5.json` | régularisation L5 (variation transport, LC) |
| `README.md` | principe du workflow, étapes, statuts, déploiement, sécurité |
| `README-IMPORT.md` | ce fichier : opération réelle à importer, pas du workflow générique |

Le flux générique (17 nœuds, sans données opérationnelles) est toujours dans
`argania-export-7-etapes.json`. Le flux opérationnel est dans
`argania-export-EXP-2026-014.json`.

## Ce que fait le workflow sur l'opération

1. Reçoit `{"scenario":"nominal"}` ou `{"scenario":"perturbe"}`, portés par
   l'opération `EXP-2026-014`.
2. Appelle `POST /api/chain` du moteur avec les données de l'opération.
3. Applique les sept garde-fous dans l'ordre (L0 à L6).
4. En nominal : répond 200 avec le dossier complet, envoie un e-mail de validation.
5. En perturbé : répond 409 avec l'étape et le motif, envoie un e-mail de blocage.

## Importer le workflow opérationnel

1. n8n → **Workflows** → *Import from File* → sélectionner
   `argania-export-EXP-2026-014.json`.
2. Ouvrir le workflow : vérifier que le nœud **Exécuter le moteur** pointe bien
   sur votre instance (URL de l'application).
3. Renseigner les variables d'environnement de l'instance n8n :

```sh
ARGANIA_API_URL=http://localhost:5305
ARGANIA_OPERATION_ID=EXP-2026-014
ARGANIA_TOKEN=                # vide = API ouverte (démonstration)
ARGANIA_SMTP_FROM=no-reply@argania.ma
ARGANIA_VALIDATION_EMAIL=responsable.export@argania.ma
```

4. Paramétrer l'identifiant SMTP dans n8n (les deux nœuds **Email**). Sans SMTP,
   remplacer les deux nœuds externes (Slack, Teams, ticket) sans toucher au reste.
5. **Activer** le workflow. L'URL d'appel devient
   `POST http://<votre-n8n>/webhook/argania-export-operation`.

## Les données réelles de l'opération

L'opération est décrite dans `operation.json`. Elle est cohérente avec toute la
documentation du projet :

| Rubrique | Valeur |
| --- | --- |
| Identifiant | EXP-2026-014 |
| Entreprise | Argania Cosmétique SARL, Casablanca |
| Produit | Huile d'argan cosmétique bio, flacon 100 ml |
| Quantité | 1 200 flacons, 100 cartons, 5 palettes |
| Valeur | 28 800 EUR |
| Incoterm® 2020 | FCA Casablanca (Aïn Sebaâ) |
| Acheteur | Botanique & Co, Lyon |
| Transport retenu | Atlas Freight, 2 501,70 EUR, départ 28/10 |
| Douane | 312 480 MAD, 12/16 champs entiers |
| Assurance | ad valorem 0,35 %, 100,80 EUR, CCI (A) |
| Paiement | CDD confirmé, 72 EUR |
| Marge nette | 14 459,80 EUR (50,2 %) |

Les brouillons (tarifs, incidents, positions douanières, partenaires) sont dans
`datasets/` : on les retrouve tels quels dans les fiches L0, L2, L3, L4, L5.

## Tester sans n8n

Avant l'import, appeler le moteur directement :

```sh
# nominal
curl -s -X POST http://localhost:5305/api/chain \
  -H 'content-type: application/json' \
  -d '{
    "operation": {
      "id": "EXP-2026-014",
      "entreprise": "Argania Cosmétique SARL",
      "produit": "Huile d'argan cosmétique bio",
      "pays_origine": "Maroc",
      "pays_destination": "France",
      "quantite": 1200,
      "valeur_totale": 28800,
      "poids_net": 360,
      "poids_brut_approx": 500,
      "volume": 7,
      "unite": "flacon 100 ml",
      "incoterm": "FCA Casablanca (Aïn Sebaâ)",
      "acheteur": "Botanique & Co (Lyon)",
      "taux_mad": 10.85,
      "expediteur": "Atlas Freight",
      "cout_expedition": 2501.7,
      "depart": "28/10/2026 09:15",
      "arrivee": "09/11/2026 18:00",
      "duree_transit": "8,1 jours",
      "champs_douane": ["10/16"],
      "regime_domicile": "Régime de franchise en douane",
      "choix_assurance": "ad valorem, 0,35 %, CCI (A)",
      "cout_assurance": 100.8,
      "choix_paiement": "Crédit documentaire confirmé",
      "cout_paiement": 72
    },
    "scenario": "nominal"
  }' | python -m json.tool
```

Résultat nominal attendu : 5 étapes valide, 2 à valider (L1 et L3),
`executable: true`.

```sh
# perturbé
curl -s -X POST http://localhost:5305/api/chain \
  -H 'content-type: application/json' \
  -d '{"operation": {"id":"EXP-2026-014","poids_total":110}, "scenario":"perturbe"}' \
  | python -m json.tool
```

Résultat perturbé attendu : `executable: false`, `etape: "L0"`,
motif « Somme des poids = 110 % au lieu de 100 % ».

## Ce que fait chaque nœud sur l'opération

| Nœud | Sur l'opération EXP-2026-014 |
| --- | --- |
| `Déclencher l'export` | reçoit le run, ajoute l'identifiant `EXP-2026-014` à la trace |
| `Exécuter le moteur` | appelle le moteur avec l'opération, timeout 30 s |
| `Contrôler la réponse` | refuse une réponse sans 7 étapes dans l'ordre L0→L6 |
| `L0 · garde-fou` | poids = 100 % (nominal) / 110 % (perturbé) → bloque en perturbé |
| `L1 · garde-fou` | obligations sourcées / datées : L1 en `a_valider` en nominal |
| `L2 · garde-fou` | offre retenue : Atlas Freight, 2 501,70 EUR, 2 331 kg |
| `L3 · garde-fou` | controles : aucun bloquant, 12/16 champs, L3 en `a_valider` |
| `L4 · garde-fou` | journal : retard 17,8 h, transit 8,1 j, un doublon ignoré |
| `L5 · garde-fou` | risque d'impayé critique → choix LC recommandé, 72 EUR |
| `L6 · garde-fou` | réconciliation : 3 300,20 EUR réalisés vs 3 262 EUR budgétés |
| `Marquer le blocage` | en perturbé : `L0`, motif « Somme des poids = 110 % » |
| `Consolider le dossier` | 7 fiches + anomalies + journal sur `EXP-2026-014` |
| `Validations humaines ?` | en nominal : oui, 2 validations (L1, L3) |
| `Demander les validations` | e-mail au responsable export |
| `Réponse : chaîne bloquée` | en perturbé : HTTP 409 |
| `Réponse : run terminé` | en nominal : HTTP 200 + dossier |

## Architecture avant/après import

Avant (données generic dans le workflow) :
`Déclencher l'export` → `Exécuter le moteur` (POST /api/chain) → 7 garde-fous

Après (données réelles portées par l'opération) :
`Déclencher l'export` (recevant `operation.json` via l'API ou le webhook)
→ `Exécuter le moteur` (données opérationnelles dans la requête)
→ 7 garde-fous (chacun connaît les chiffres de l'opération)
→ validation humaine / blocage

## Attention avant production

- Le workflow n'édite **pas** l'opération : il la reçoit et la analyse.
- Le workflow n'édite **pas** le transport, l'assurance, le paiement : il
  recommande, l'humain décide.
- L'API reste démonstrative si `ARGANIA_TOKEN` n'est pas défini des deux côtés.
- Le CORS est ouvert (`*`) par défaut : à restreindre à l'origine du workflow.
- Aucune connexion officielle (PortNet, ADII, CPNP, ONSSA), aucune DUM, aucun
  paiement, aucune assurance exécutés.
