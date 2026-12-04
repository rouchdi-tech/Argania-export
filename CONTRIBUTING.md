# Contribuer

Merci de l’intérêt porté à **Chaîne IA export — Argania**. Ce dépôt est un projet
académique de fin de module ; les corrections, remarques et améliorations sont
bienvenues, dans le respect du périmètre décrit ci-dessous.

## Périmètre

- Le projet illustre une opération d’exportation **fictive** (`EXP-2026-014`).
- Aucun système officiel (PortNet, ADII, CPNP, ONSSA) n’est connecté.
- Aucune donnée réelle de douane, de paiement ou d’assurance ne doit être ajoutée.
- Les calculs, contrôles et arbitrages restent **déterministes** : l’IA rédige,
  elle ne calcule ni ne décide.

## Avant d’ouvrir une pull request

```sh
bun install
bun run typecheck
bun run test
bun run build
```

Pour les changements documentaires :

```sh
bun run livrables          # si les livrables générés sont concernés
bun run check:livrables    # régénère et vérifie : deux passes, formats, manifeste
bun run check:impression   # rend le support en PDF et vérifie chaque page
```

Après une modification de `docs/presentation/index.html`, `check:impression`
rend le support par Chrome headless et échoue si une page déborde ou garde plus
de 30 mm de vide avant le pied de page. Sans Chrome ni PyMuPDF, il se déclare
ignoré au lieu d'échouer. Pour contrôler un PDF déjà rendu — le PDF de travail de
la racine, un export de la production — sans rendre la page source :
`python scripts/check-presentation-print.py --pdf CHEMIN` (mêmes règles, PyMuPDF
seul suffit).

Vérifiez que les liens Markdown du `README.md` pointent vers des fichiers
existants : la CI exécute ce contrôle.

Les totaux affichés (28 800 EUR, 312 480 MAD, 50,2 %, 456 s, 7,8 Mo…) sont relus
par `python scripts/check-chiffres.py` : modifiez la source (`operation.json`,
`durees.json`, la fiche L3), pas le chiffre dans la prose.

## Fins de ligne

`.gitattributes` fige le texte en LF (`* text=auto eol=lf`), quel que soit le
poste. Sans cette règle, un Windows en `core.autocrlf=true` réextrait le texte en
CRLF et `git status` signale comme modifiés des fichiers que `bun run livrables`
vient d’écrire en LF, alors que leur contenu est identique.

Une seule exception : les journaux CSV (`*.csv text eol=crlf`), que le générateur
écrit en CRLF pour Excel. Ne les convertissez pas et ne les ouvrez pas en
réécrivant les fins de ligne : `bun run check:livrables` compare les octets et
échouera au moindre écart.

## Convention de commits

Les messages suivent une forme lisible et au présent :

```text
Ajoute le contrôle de cohérence du poids taxable
Corrige le calcul de la couverture des risques
Documente la conformité au cahier des charges
```

## Règles de contenu

- Données estimatives et fictives : le préciser dans tout nouveau document.
- Pas de secret, de jeton ni de donnée personnelle dans le dépôt.
- Un chiffre affiché doit être reproductible par le moteur ou tracé dans un
  journal d’exécution.
- Les documents officiels simulés portent la mention « préparatoire, non déposé ».

## Signaler un problème

Utilisez les modèles d’issue prévus dans `.github/ISSUE_TEMPLATE/`. Pour un
problème de sécurité, suivez [`SECURITY.md`](SECURITY.md).
