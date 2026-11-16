# Documentation

Tout ce qui entoure la chaîne : la démonstration, les livrables, l'automatisation
et les preuves. L'application elle-même est décrite dans le
[README principal](../README.md).

| Dossier | Contenu | Point d'entrée |
| --- | --- | --- |
| [`presentation/`](presentation/index.html) | Support de soutenance, 21 diapositives A4 paysage, imprimable en PDF | `presentation/index.html` |
| [`demo/`](demo/GUIDE-DEMONSTRATION.md) | Guide de démonstration de 6 minutes, chiffres attendus, questions du jury | `demo/GUIDE-DEMONSTRATION.md` |
| [`workflow/`](workflow/README.md) | Workflow automatisé : contrat d'API, statuts, n8n, une fiche par étape | `workflow/README.md` |
| [`video/`](video/README.md) | Vidéo narrée de 4 min 58, 13 séquences dessinées, et sa chaîne de production | `video/chaine-ia-import-export.mp4` |
| [`captures/`](captures) | Six captures d'écran du run nominal (cockpit, L0, L1, L3, L6, dossier) | — |

## Lire le support de soutenance

GitHub affiche les fichiers HTML comme du code. Pour le voir en diapositives,
servir le dossier `docs` :

```sh
python -m http.server 8099 --directory docs
# puis http://localhost:8099/presentation/index.html
```

Le bouton « Imprimer / PDF » du bandeau produit un PDF A4 paysage, une
diapositive par page.

## Ordre de lecture conseillé

1. **Présentation** — la démonstration en 21 diapositives, du problème à la feuille de route.
2. **Guide** — le parcours à jouer en soutenance, avec les chiffres à annoncer et les pièges à éviter.
3. **Workflow** — comment la chaîne devient un processus déclenché, contrôlé et audité.
4. **Fiches d'étape** (`workflow/etapes/L0.md` … `L6.md`) — le détail opérationnel de chaque livrable.
5. **Vidéo** — la version commentée, utile quand la démonstration en direct n'est pas possible.

## Règle de vérité

Toutes les données sont **estimatives et fictives**. Aucun système officiel
(PortNet, ADII, CPNP, ONSSA) n'est connecté, aucune déclaration n'est déposée,
aucun paiement ni contrat d'assurance n'est exécuté. Les documents de ce dossier
décrivent une préparation, pas une conformité.
