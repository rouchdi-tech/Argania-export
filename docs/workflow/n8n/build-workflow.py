"""Génère le workflow n8n des sept étapes (docs/workflow/n8n/argania-export-7-etapes.json).

Le JSON est produit par ce script pour que le graphe reste cohérent : les
connexions sont déduites de la liste des nœuds, jamais recopiées à la main.
Usage : python docs/workflow/n8n/build-workflow.py
"""

import json
import uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "argania-export-7-etapes.json"
NS = uuid.UUID("6f1c1f4e-2f5b-4f0e-9a41-2d7a7c1b0000")

API = "={{ $env.ARGANIA_API_URL || 'http://localhost:5305' }}"
MAIL = "={{ $env.ARGANIA_VALIDATION_EMAIL || 'responsable.export@argania.ma' }}"

STEPS = [
    ("L0", "Sourcing scoré", "somme des poids = 100 %, score calculé"),
    ("L1", "Conformité réglementaire", "obligations sourcées et datées"),
    ("L2", "Logistique et documents", "offre retenue, pièces transport réunies"),
    ("L3", "Dossier douanier", "aucun contrôle bloquant, champs exploitables"),
    ("L4", "Suivi de l'expédition", "événements ordonnés et dédoublonnés"),
    ("L5", "Financement et risques", "exposition couverte, risque critique traité"),
    ("L6", "Performance", "écart budgétaire réconcilié"),
]

nodes, connections = [], {}


def uid(name: str) -> str:
    return str(uuid.uuid5(NS, name))


def add(name, ntype, version, params, x, y, notes=None, extra=None):
    node = {
        "parameters": params,
        "id": uid(name),
        "name": name,
        "type": ntype,
        "typeVersion": version,
        "position": [x, y],
    }
    if notes:
        node["notes"] = notes
        node["notesInFlow"] = False
    if extra:
        node.update(extra)
    nodes.append(node)


add(
    "Déclencher l'export",
    "n8n-nodes-base.webhook",
    2,
    {
        "path": "argania-export",
        "httpMethod": "POST",
        "responseMode": "responseNode",
        "options": {},
    },
    0,
    300,
    "POST /webhook/argania-export { \"scenario\": \"nominal\" | \"perturbe\" }. "
    "Réponse renvoyée au demandeur (script, Teams, bouton interne).",
    extra={"webhookId": uid("webhook-path")},
)

add(
    "Exécuter le moteur",
    "n8n-nodes-base.httpRequest",
    4.2,
    {
        "method": "POST",
        "url": API + "/api/chain",
        "sendHeaders": True,
        "headerParameters": {"parameters": [{"name": "x-argania-token", "value": "={{ $env.ARGANIA_TOKEN || '' }}"}]},
        "sendBody": True,
        "specifyBody": "json",
        "jsonBody": "={{ JSON.stringify({ scenario: $json.body?.scenario === 'perturbe' ? 'perturbe' : 'nominal' }) }}",
        "options": {
            "timeout": 20000,
            "response": {"response": {"neverError": True}},
        },
    },
    220,
    300,
    "Le moteur de règles reste la seule source de calcul : n8n n'orchestre que "
    "l'enchaînement, les validations et les notifications.",
)

add(
    "Contrôler la réponse",
    "n8n-nodes-base.code",
    2,
    {
        "jsCode": "\n".join([
            "// Garde-fou d'orchestration : la chaîne doit renvoyer sept étapes.",
            "const payload = $json;",
            "if (!payload || !Array.isArray(payload.etapes) || payload.etapes.length !== 7) {",
            "  throw new Error('Réponse inattendue du moteur : sept étapes attendues, reçu ' +",
            "    (payload && payload.etapes ? payload.etapes.length : 'aucune'));",
            "}",
            "const ordre = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6'];",
            "payload.etapes.forEach((etape, i) => {",
            "  if (etape.id !== ordre[i]) {",
            "    throw new Error('Ordre des étapes incohérent : ' + etape.id + ' en position ' + i);",
            "  }",
            "});",
            "return [{ json: payload }];",
        ]),
    },
    440,
    300,
    "Vérifie la forme du paquet avant d'ouvrir les garde-fous : une réponse "
    "incomplète arrête le run au lieu de produire un dossier partiel.",
)

x = 660
for index, (step, label, condition) in enumerate(STEPS):
    name = f"{step} · garde-fou"
    add(
        name,
        "n8n-nodes-base.if",
        2,
        {
            "conditions": {
                "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
                "conditions": [
                    {
                        "id": uid(f"{step}-cond"),
                        "leftValue": f"={{{{ $json.etapes[{index}].statut }}}}",
                        "rightValue": "bloque",
                        "operator": {"type": "string", "operation": "notEquals"},
                    }
                ],
                "combinator": "and",
            },
            "options": {},
        },
        x,
        300,
        f"{step} — {label}. Passage autorisé si : {condition}.",
    )
    x += 200

add(
    "Marquer le blocage",
    "n8n-nodes-base.code",
    2,
    {
        "jsCode": "\n".join([
            "const payload = $json;",
            "const bloquee = payload.etapes.find((e) => e.statut === 'bloque');",
            "return [{ json: {",
            "  statut: 'bloque',",
            "  runId: payload.runId,",
            "  etape: bloquee ? bloquee.id : payload.etape_bloquante,",
            "  libelle: bloquee ? bloquee.libelle : null,",
            "  motif: bloquee ? bloquee.motif : null,",
            "  anomalies_bloquantes: payload.synthese.anomalies_bloquantes,",
            "  journal: payload.journal.length,",
            "} }];",
        ]),
    },
    660,
    620,
    "Aucun livrable n'est diffusé tant qu'une règle bloquante n'est pas levée : "
    "on notifie le métier avec la règle et l'étape concernées.",
)

add(
    "Notifier le blocage",
    "n8n-nodes-base.emailSend",
    2.6,
    {
        "fromEmail": "={{ $env.ARGANIA_SMTP_FROM || 'no-reply@argania.ma' }}",
        "toEmail": MAIL,
        "subject": "=[Argania] Chaîne bloquée à {{ $json.etape }} — {{ $json.runId }}",
        "emailFormat": "text",
        "text": "=La chaîne d'export s'est arrêtée à l'étape {{ $json.etape }} ({{ $json.libelle }}).\n\nMotif : {{ $json.motif }}\n\nRun : {{ $json.runId }}\nAnomalies bloquantes : {{ $json.anomalies_bloquantes }}\n\nAucun livrable n'a été diffusé. Corrigez la donnée source puis relancez le run.\n",
        "options": {},
    },
    880,
    620,
    "Nécessite un identifiant SMTP (voir docs/workflow/n8n/README.md). "
    "Remplaçable par Slack, Teams ou un ticket Jira sans toucher au reste.",
    extra={"onError": "continueRegularOutput"},
)

add(
    "Réponse : chaîne bloquée",
    "n8n-nodes-base.respondToWebhook",
    1.1,
    {
        "respondWith": "json",
        "responseBody": "={{ { ok: false, statut: $json.statut, runId: $json.runId, etape: $json.etape, motif: $json.motif } }}",
        "options": {"responseCode": 409},
    },
    1100,
    620,
    "Le demandeur reçoit 409 et la règle en cause : l'échec est explicite, pas silencieux.",
)

add(
    "Consolider le dossier",
    "n8n-nodes-base.code",
    2,
    {
        "jsCode": "\n".join([
            "const p = $json;",
            "const aValider = p.etapes.filter((e) => e.statut === 'a_valider');",
            "const dossier = {",
            "  runId: p.runId,",
            "  runAt: p.runAt,",
            "  scenario: p.scenario,",
            "  operation: p.operation,",
            "  executable: p.executable,",
            "  synthese: p.synthese,",
            "  etapes: p.etapes.map((e) => ({",
            "    id: e.id,",
            "    libelle: e.libelle,",
            "    metier: e.metier,",
            "    statut: e.statut,",
            "    livrables: e.livrables,",
            "    indicateurs: e.indicateurs,",
            "    motif: e.motif,",
            "    suivante: e.suivant ? e.suivant.id + ' — ' + e.suivant.condition : 'fin de chaîne',",
            "  })),",
            "  anomalies: p.anomalies,",
            "  alertes: p.alertes,",
            "  journal: p.journal,",
            "};",
            "return [{ json: {",
            "  runId: p.runId,",
            "  dossier,",
            "  dossier_json: JSON.stringify(dossier, null, 2),",
            "  a_valider: aValider.map((e) => ({ id: e.id, libelle: e.libelle, motif: e.motif })),",
            "  livrables: p.etapes.map((e) => e.id + ' : ' + e.livrables.join(' / ')).join('\\n'),",
            "  synthese: p.synthese,",
            "} }];",
        ]),
    },
    2060,
    300,
    "Assemble le dossier de preuves : sept fiches, anomalies, alertes et journal. "
    "C'est l'objet à archiver dans le stockage de l'entreprise.",
)

add(
    "Validations humaines ?",
    "n8n-nodes-base.if",
    2,
    {
        "conditions": {
            "options": {"caseSensitive": True, "leftValue": "", "typeValidation": "loose", "version": 2},
            "conditions": [
                {
                    "id": uid("validations-cond"),
                    "leftValue": "={{ $json.a_valider.length }}",
                    "rightValue": 0,
                    "operator": {"type": "number", "operation": "gt"},
                }
            ],
            "combinator": "and",
        },
        "options": {},
    },
    2280,
    300,
    "Une étape « à valider » n'arrête pas la chaîne mais exige une décision humaine "
    "consignée avant diffusion externe.",
)

add(
    "Demander les validations",
    "n8n-nodes-base.emailSend",
    2.6,
    {
        "fromEmail": "={{ $env.ARGANIA_SMTP_FROM || 'no-reply@argania.ma' }}",
        "toEmail": MAIL,
        "subject": "=[Argania] {{ $json.a_valider.length }} validation(s) requise(s) — {{ $json.runId }}",
        "emailFormat": "text",
        "text": "=Le run {{ $json.runId }} a produit ses sept livrables.\n\nÀ valider :\n{{ $json.a_valider.map(v => '- ' + v.id + ' — ' + v.libelle + '\\n  ' + (v.motif || 'aucun motif')).join('\\n') }}\n\nLivrables :\n{{ $json.livrables }}\n\nDossier joint à la réponse du workflow (dossier_json).\n",
        "options": {},
    },
    2500,
    180,
    "Le métier reçoit les étapes à arbitrer, avec la règle en cause. "
    "La décision se consigne hors workflow (compte rendu, ERP) puis le run est relancé.",
    extra={"onError": "continueRegularOutput"},
)

add(
    "Réponse : run terminé",
    "n8n-nodes-base.respondToWebhook",
    1.1,
    {
        "respondWith": "json",
        "responseBody": "={{ { ok: true, runId: $json.runId, synthese: $json.synthese, a_valider: $json.a_valider, dossier: $json.dossier } }}",
        "options": {"responseCode": 200},
    },
    2720,
    300,
    "La réponse contient le dossier complet : l'appelant peut l'archiver, "
    "l'envoyer au client ou le rejouer dans le cockpit.",
)

# Connexions explicites : sortie 0 = étape suivante, sortie 1 = blocage.
connections = {
    "Déclencher l'export": {"main": [[{"node": "Exécuter le moteur", "type": "main", "index": 0}]]},
    "Exécuter le moteur": {"main": [[{"node": "Contrôler la réponse", "type": "main", "index": 0}]]},
    "Contrôler la réponse": {"main": [[{"node": "L0 · garde-fou", "type": "main", "index": 0}]]},
}

for index, (step, _, _) in enumerate(STEPS):
    suivante = STEPS[index + 1][0] + " · garde-fou" if index + 1 < len(STEPS) else "Consolider le dossier"
    connections[f"{step} · garde-fou"] = {
        "main": [
            [{"node": suivante, "type": "main", "index": 0}],
            [{"node": "Marquer le blocage", "type": "main", "index": 0}],
        ]
    }

connections["Marquer le blocage"] = {"main": [[{"node": "Notifier le blocage", "type": "main", "index": 0}]]}
connections["Notifier le blocage"] = {"main": [[{"node": "Réponse : chaîne bloquée", "type": "main", "index": 0}]]}
connections["Consolider le dossier"] = {"main": [[{"node": "Validations humaines ?", "type": "main", "index": 0}]]}
connections["Validations humaines ?"] = {
    "main": [
        [{"node": "Demander les validations", "type": "main", "index": 0}],
        [{"node": "Réponse : run terminé", "type": "main", "index": 0}],
    ]
}
connections["Demander les validations"] = {"main": [[{"node": "Réponse : run terminé", "type": "main", "index": 0}]]}

workflow = {
    "name": "Argania — chaîne d'export en 7 étapes",
    "nodes": nodes,
    "connections": connections,
    "settings": {"executionOrder": "v1", "saveManualExecutions": True, "callerPolicy": "workflowsFromSameOwner"},
    "pinData": {},
    "meta": {
        "instanceId": "argania-demo",
        "description": "Orchestration des sept étapes EXP-2026-014 : moteur déterministe appelé par API, garde-fous par étape, validation humaine, dossier de preuves.",
    },
}

names = {node["name"] for node in nodes}
for src, item in connections.items():
    assert src in names, f"connexion depuis un nœud inconnu : {src}"
    for branch in item["main"]:
        for edge in branch:
            assert edge["node"] in names, f"connexion vers un nœud inconnu : {edge['node']}"

OUT.write_text(json.dumps(workflow, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"{OUT.name} : {len(nodes)} nœuds, {len(connections)} sources de connexions")
