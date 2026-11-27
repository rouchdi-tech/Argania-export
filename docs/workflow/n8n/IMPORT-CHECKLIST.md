# Checklist d'import n8n — EXP-2026-014

Avant d'activer le workflow, vérifier ces points dans l'ordre.

## 1. Fichier à importer

- [ ] Fichier importé : `docs/workflow/n8n/argania-export-EXP-2026-014.json`
- [ ] Nombre de nœuds affiché : 17
- [ ] Nœuds existants : `Déclencher l'export`, `Exécuter le moteur`, 7 × `· garde-fou`, `Contrôler la réponse`, `Marquer le blocage`, `Notifier le blocage`, `Réponse : chaîne bloquée`, `Consolider le dossier`, `Validations humaines ?`, `Demander les validations`, `Réponse : run terminé`

## 2. URL du moteur

- [ ] Nœud **Exécuter le moteur** pointe sur `ARGANIA_API_URL` (ex. `http://localhost:5305`)
- [ ] Port du moteur ouvert et l'application démarrée (`bun run dev`)
- [ ] Test curl sans n8n réussi :

```sh
curl -s -X POST http://localhost:5305/api/chain \
  -H 'content-type: application/json' \
  -d '{"scenario":"nominal"}' | python -m json.tool
```

## 3. Scénarios

- [ ] Nominal : réponse 200, 5 étapes valide, 2 à valider (L1, L3)
- [ ] Perturbé : réponse 409, étape L0, motif « Somme des poids = 110 % au lieu de 100 % »

## 4. Variables d'environnement n8n

- [ ] `ARGANIA_API_URL=http://localhost:5305`
- [ ] `ARGANIA_OPERATION_ID=EXP-2026-014`
- [ ] `ARGANIA_TOKEN=` laissé vide en démo
- [ ] `ARGANIA_SMTP_FROM=no-reply@argania.ma`
- [ ] `ARGANIA_VALIDATION_EMAIL=responsable.export@argania.ma`

## 5. E-mail / notifications

- [ ] Identifiant SMTP sélectionné sur les deux nœuds `emailSend`
- [ ] Ou substitution par Slack / Teams / ticket Jira (même schéma d'entrée)

## 5bis. Archivage (optionnel)

- [ ] Nœud de stockage ajouté après `Consolider le dossier` (S3, Postgres, Drive)
- [ ] Champ `dossier_json` écrit tel quel

## 6. Activation

- [ ] Workflow activé : URL d'appel = `POST http://<votre-n8n>/webhook/argania-export-operation`
- [ ] Test d'appel :

```sh
curl -s -X POST http://<votre-n8n>/webhook/argania-export-operation \
  -H 'content-type: application/json' \
  -d '{"operation": {"id":"EXP-2026-014"}, "scenario":"nominal"}'
```

## 7. Après activation

- [ ] Historique des runs visible dans n8n
- [ ] Run nominal : dossier complet, e-mail de validation envoyé
- [ ] Run perturbé : blocage L0, e-mail de blocage envoyé
- [ ] Cors du moteur restreint à l'origine du workflow si production

## Documents joints

- `operation.json` : opération réelle EXP-2026-014
- `datasets/comparateur-transport.json` : offres L2
- `datasets/partenaires-sourcing.json` : partenaires L0
- `datasets/incidents-l4.json` : journal L4
- `datasets/douane-positions.json` : positions douanières L3
- `datasets/tarifs-paiement.json` : instruments L5
- `datasets/regles-l5.json` : règles L5
- `README.md` : principe du workflow, statuts, déploiement, sécurité
- `README-IMPORT.md` : ce fichier
