# Workflow d'export automatisé — sept étapes, sept garde-fous

Le cockpit de l'application montre la chaîne ; il ne la **pilote** pas. Ce dossier
décrit le passage à un workflow exécuté par un orchestrateur, ici **n8n** :
déclenchement, appel du moteur, contrôle par étape, validation humaine,
notification et dossier de preuves archivé.

Le moteur de règles reste la seule source de calcul. L'orchestrateur ne recalcule
rien : il enchaîne, contrôle, notifie et journalise.

![Logigramme du workflow : sept étapes, sept garde-fous, un seul chemin de blocage](../images/logigramme-workflow.svg)

*Versions : [`../images/logigramme-workflow.svg`](../images/logigramme-workflow.svg) (vectoriel, utilisé par le support de soutenance), [`../images/logigramme-workflow.png`](../images/logigramme-workflow.png) (3000 × 3804, pour la vidéo) et [`../images/logigramme-workflow.pdf`](../images/logigramme-workflow.pdf) (une page lisible, décisions oui/non par étape), régénérées par `python scripts/gen-logigramme.py`.*

```
Demandeur (script, Teams, formulaire)
        │  POST /webhook/argania-export { scenario }
        ▼
   n8n : Déclencher → Exécuter le moteur → Contrôler la réponse
        │                                        │
        │                          POST /api/chain (moteur déterministe)
        ▼
   L0 → L1 → L2 → L3 → L4 → L5 → L6     (sept garde-fous successifs)
        │                    │
        │ bloqué             │ fin de chaîne
        ▼                    ▼
   Notifier + 409      Consolider le dossier
                             │
                  ┌──────────┴──────────┐
        étapes à valider            tout validé
                  ▼                     ▼
      Demander les validations    Réponse 200 + dossier
```

## Pourquoi un orchestrateur

| Besoin | Cockpit seul | Workflow n8n |
| --- | --- | --- |
| Déclenchement par un autre système | non | webhook, cron, formulaire |
| Arrêt sur règle bloquante | visuel | garde-fou qui coupe le run |
| Validation humaine consignée | commentaire | notification + décision tracée |
| Diffusion externe maîtrisée | manuelle | conditionnée aux statuts |
| Reprise et rejeu | rechargement | runId, journal, réponse 409 |
| Archivage | téléchargement | nœud de stockage (S3, Postgres, Drive) |

## Contrat d'API

Le Worker expose le moteur (voir `src/worker/index.ts`, résumé dans
`src/lib/orchestration.ts`).

### `POST /api/chain`

```json
{ "scenario": "nominal" }
```

Réponse `200` (extrait) :

```json
{
  "runId": "RUN-20261115T134010-N",
  "scenario": "nominal",
  "executable": true,
  "etape_bloquante": null,
  "operation": { "id": "EXP-2026-014", "valeur_totale": 28800, "taux_mad": 10.85 },
  "etapes": [
    {
      "id": "L0",
      "libelle": "Sourcing et sélection des partenaires",
      "metier": "Achats / développement",
      "statut": "valide",
      "bloque": false,
      "motif": null,
      "indicateurs": { "meilleur_score": 93.5, "poids_total": 100 },
      "livrables": ["XLSX", "CSV"],
      "suivant": { "id": "L1", "condition": "score calculé : somme des poids = 100 %" }
    }
  ],
  "synthese": { "etapes_validees": 5, "etapes_a_valider": 2, "etapes_bloquees": 0 },
  "anomalies": [],
  "alertes": [],
  "journal": []
}
```

### `GET /api/chain/:step?scenario=nominal`

Une seule étape et les lignes de journal qui la concernent : c'est ce qu'appelle
un nœud n8n par étape si l'on préfère un workflow à appels séparés.

### Codes de retour

| Code | Cas |
| --- | --- |
| 200 | run exécuté (même si des étapes sont à valider ou bloquées : le statut est dans le corps) |
| 401 | `x-argania-token` absent ou faux alors que `ARGANIA_TOKEN` est défini |
| 404 | étape inconnue (`/api/chain/L9`) |

## Les trois statuts, et rien d'autre

Le statut d'une étape est **dérivé des anomalies du moteur**, jamais d'une
appréciation libre :

| Statut | Règle de calcul | Effet dans n8n |
| --- | --- | --- |
| `bloque` | anomalie de sévérité `bloquant` sur l'étape, ou garde-fou du moteur déclenché (`l0.blocked`, `l3.blocked`) | le run s'arrête, notification, réponse 409 |
| `a_valider` | au moins une anomalie `majeur` | le run continue, validation humaine demandée avant diffusion |
| `valide` | aucune anomalie bloquante ou majeure (les mineures sont tolérées) | passage direct à l'étape suivante |

## Correspondance étapes ↔ nœuds du workflow

| Étape | Nœud n8n | Condition de passage | Livrables |
| --- | --- | --- | --- |
| — | `Déclencher l'export` | webhook POST | — |
| — | `Exécuter le moteur` | `POST /api/chain` | — |
| — | `Contrôler la réponse` | sept étapes, ordre L0→L6 | — |
| L0 | `L0 · garde-fou` | poids = 100 %, score calculé | XLSX, CSV |
| L1 | `L1 · garde-fou` | obligations sourcées et datées | DOCX, XLSX, CSV |
| L2 | `L2 · garde-fou` | offre retenue, pièces transport | XLSX, CSV |
| L3 | `L3 · garde-fou` | aucun contrôle douanier bloquant | DOCX, XLSX, JSON |
| L4 | `L4 · garde-fou` | événements ordonnés, sans doublon | CSV, XLSX |
| L5 | `L5 · garde-fou` | exposition couverte, risque critique traité | XLSX, CSV |
| L6 | `L6 · garde-fou` | réconciliation des coûts | XLSX, CSV |
| — | `Consolider le dossier` | assemble fiches, anomalies, journal | JSON |
| — | `Validations humaines ?` | `etapes_a_valider > 0` | — |
| — | `Demander les validations` | e-mail au responsable export | — |
| — | `Réponse : run terminé` | dossier complet à l'appelant | — |
| — | `Marquer / Notifier le blocage` | motif + règle, réponse 409 | — |

Chaque étape a sa fiche : [`etapes/L0.md`](etapes/L0.md) … [`etapes/L6.md`](etapes/L6.md).

## Déploiement

1. Servir l'application (le moteur répond sur `/api/chain`) :
   `bun run dev` en local, `bun run build` puis déploiement du Worker ensuite.
2. Importer le workflow : [`n8n/README.md`](n8n/README.md).
3. Renseigner les variables d'environnement n8n :

| Variable | Rôle | Exemple |
| --- | --- | --- |
| `ARGANIA_API_URL` | base de l'application | `http://localhost:5305` |
| `ARGANIA_TOKEN` | jeton partagé attendu par l'API (optionnel) | `jeton-long-aleatoire` |
| `ARGANIA_SMTP_FROM` | expéditeur des notifications | `no-reply@argania.ma` |
| `ARGANIA_VALIDATION_EMAIL` | destinataire des validations | `responsable.export@argania.ma` |

4. Créer un identifiant SMTP dans n8n et le sélectionner sur les deux nœuds
   `emailSend`. Sans SMTP, ces nœuds peuvent être remplacés par Slack, Teams ou
   un ticket Jira sans toucher au reste du graphe.

## Exploitation

- **Rejeu** : les calculs sont déterministes et horodatés ; relancer un run avec
  les mêmes entrées reproduit les mêmes sept fiches (seul `runId` change).
- **Tentatives** : activer *Retry on Fail* (2 tentatives, 2 s) sur
  `Exécuter le moteur` ; le nœud HTTP n'est pas idempotent côté n8n mais l'est
  côté moteur, donc un doublon de run ne corrompt rien.
- **Traçabilité** : chaque réponse contient `journal` (26 entrées sur le jeu
  nominal) et `anomalies` (18 règles référencées par identifiant `RG-Lx-yy`).
- **Archivage** : ajouter un nœud de stockage après `Consolider le dossier`
  (S3, Postgres, Drive). Le champ `dossier_json` est prêt à être écrit tel quel.
- **Arrêt d'urgence** : désactiver le workflow dans n8n coupe tout déclenchement
  sans perdre l'historique des runs déjà exécutés.

## Sécurité

- Aucun secret dans le workflow : jeton, URL et adresses passent par
  l'environnement n8n.
- Par défaut l'API accepte les appels sans jeton (démonstration locale). En
  production, définir `ARGANIA_TOKEN` côté Worker et la même valeur dans n8n.
- Le CORS de l'API est ouvert (`*`) pour permettre les tests navigateur : à
  restreindre à l'origine de l'orchestrateur avant mise en production.
- Les e-mails ne contiennent que des identifiants, des statuts et des règles :
  jamais de données bancaires ni de pièces jointes contractuelles.

## Limites assumées

- Données estimatives et fictives ; aucun système officiel (PortNet, ADII,
  CPNP, ONSSA) n'est connecté et aucune déclaration n'est déposée.
- L'orchestrateur ne signe ni ne diffuse de document contractuel : la diffusion
  externe reste une action humaine hors workflow.
- Le graphe a été validé par contrôle structurel et par exécution de ses nœuds
  Code hors n8n (voir `n8n/README.md`) ; il n'a pas encore été lancé dans une
  instance n8n installée sur cette machine.
- Un seul scénario d'exécution à la fois : pas de parallélisation des sept
  étapes, volontairement, pour que l'ordre et les garde-fous restent lisibles.
