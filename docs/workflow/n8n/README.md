# Workflow n8n — import et exécution

Fichier à importer : **`argania-export-7-etapes.json`** (17 nœuds), généré par
`build-workflow.py` pour que le graphe reste cohérent.

## Importer

1. n8n → **Workflows** → *Import from File* → `argania-export-7-etapes.json`.
2. Ouvrir le workflow, vérifier les deux nœuds `emailSend` (identifiant SMTP).
3. Renseigner les variables d'environnement de l'instance n8n :

```sh
ARGANIA_API_URL=http://localhost:5305
ARGANIA_TOKEN=                # vide = API ouverte (démonstration)
ARGANIA_SMTP_FROM=no-reply@argania.ma
ARGANIA_VALIDATION_EMAIL=responsable.export@argania.ma
```

4. **Activer** le workflow : l'URL d'appel devient
   `POST http://<votre-n8n>/webhook/argania-export`.

Docker : les variables se passent au conteneur (`-e ARGANIA_API_URL=...`) ; si
n8n tourne dans un conteneur et l'application sur la machine hôte, utiliser
`http://host.docker.internal:5305` (Docker Desktop) ou l'IP de l'hôte.

## Appeler

```sh
# run nominal
curl -s -X POST http://localhost:5678/webhook/argania-export \
  -H 'content-type: application/json' -d '{"scenario":"nominal"}'

# run perturbé : la chaîne doit s'arrêter à L0 et répondre 409
curl -s -X POST http://localhost:5678/webhook/argania-export \
  -H 'content-type: application/json' -d '{"scenario":"perturbe"}'
```

Résultat attendu :

| Scénario | Réponse | Contenu |
| --- | --- | --- |
| nominal | 200 | `dossier` complet, 5 étapes validées, 2 à valider (L1, L3), e-mail de validation |
| perturbé | 409 | `etape: "L0"`, motif « Somme des poids = 110 % », e-mail de blocage |

## Ce que fait chaque nœud

| Nœud | Type | Rôle |
| --- | --- | --- |
| `Déclencher l'export` | Webhook POST | point d'entrée, réponse renvoyée au demandeur |
| `Exécuter le moteur` | HTTP Request | `POST /api/chain`, jeton optionnel, 20 s de délai |
| `Contrôler la réponse` | Code | refuse une réponse sans sept étapes dans l'ordre |
| `L0 · garde-fou` … `L6 · garde-fou` | IF | passage si le statut n'est pas `bloque` |
| `Marquer le blocage` | Code | étape, motif, compteur d'anomalies bloquantes |
| `Notifier le blocage` | Email | alerte au responsable export |
| `Réponse : chaîne bloquée` | Respond | HTTP 409 explicite |
| `Consolider le dossier` | Code | sept fiches + anomalies + journal, prêt à archiver |
| `Validations humaines ?` | IF | `a_valider > 0` |
| `Demander les validations` | Email | liste des étapes à arbitrer |
| `Réponse : run terminé` | Respond | HTTP 200 + dossier complet |

## Vérifications faites hors n8n

`python docs/workflow/n8n/build-workflow.py` puis contrôle du graphe : 17 nœuds,
aucun nœud orphelin, chaque `if` relié à l'étape suivante et au blocage.

Les trois nœuds Code ont été exécutés sur les **vraies réponses** de l'API
(`nominal` et `perturbé`) :

- contrôle de forme : accepte 7 étapes dans l'ordre, refuse une réponse tronquée ;
- marquage du blocage : `L0`, motif « Somme des poids = 110 % au lieu de 100 % » ;
- consolidation : 7 fiches, 2 validations attendues (L1, L3), 26 entrées de
  journal, JSON sérialisable.

**Non fait** : import et exécution réels dans une instance n8n (aucune instance
installée ici). Les paramètres suivent le schéma n8n (webhook v2, HTTP Request
4.2, IF v2, Code v2, Respond 1.1) ; un premier import peut demander de
re-sélectionner l'identifiant SMTP et de confirmer les versions de nœuds selon
votre version de n8n.

## Adapter sans tout casser

- **Remplacer l'e-mail par Slack** : remplacer les deux nœuds `emailSend`, garder
  les mêmes entrées (`$json.a_valider`, `$json.etape`, `$json.motif`).
- **Archiver le dossier** : insérer un nœud S3/Postgres après
  `Consolider le dossier` et écrire `dossier_json`.
- **Appeler étape par étape** : remplacer `Exécuter le moteur` par sept nœuds
  HTTP sur `/api/chain/L0` … `/api/chain/L6` (même contrat, une étape à la fois).
- **Passer à Make/Zapier** : la logique se transpose en router + filtres ; seul
  le nœud Code devient « function/module » avec le même code JavaScript.
