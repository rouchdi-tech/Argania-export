# Schémas versionnés

Copies locales des schémas officiels utilisés par
[`scripts/check-metadata.py`](../check-metadata.py). Elles permettent de valider
les métadonnées du dépôt **sans accès réseau**, en local comme en CI.

| Fichier | Source | Version |
| --- | --- | --- |
| `issue-forms.json` | <https://json.schemastore.org/github-issue-forms.json> | SchemaStore, copie du 2026-11-27 |
| `issue-config.json` | <https://json.schemastore.org/github-issue-config.json> | SchemaStore, copie du 2026-11-27 |
| `cff-1.2.0.json` | <https://raw.githubusercontent.com/citation-file-format/citation-file-format/1.2.0/schema.json> | Citation File Format 1.2.0 |

Les schémas ne sont pas modifiés : ce sont des copies conformes, identifiées par
leur `$id` d'origine.

## Mettre à jour

```sh
curl -fsSL -o scripts/schemas/issue-forms.json  https://json.schemastore.org/github-issue-forms.json
curl -fsSL -o scripts/schemas/issue-config.json https://json.schemastore.org/github-issue-config.json
curl -fsSL -o scripts/schemas/cff-1.2.0.json \
  https://raw.githubusercontent.com/citation-file-format/citation-file-format/1.2.0/schema.json
python scripts/check-metadata.py
```

Une montée de version majeure de CFF demande un nouveau fichier
(`cff-1.3.0.json`, par exemple) et la mise à jour du nom dans
`check-metadata.py` et `CITATION.cff`.
