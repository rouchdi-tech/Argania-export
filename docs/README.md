# Documentation

Tout ce qui entoure la chaîne : le marché, la démonstration, les livrables,
l'automatisation et les preuves. L'application elle-même est décrite dans le
[README principal](../README.md).

| Dossier | Contenu | Point d'entrée |
| --- | --- | --- |
| [`dossier/`](dossier/DOSSIER-ARGANIA.docx) | Dossier de soutenance Word regroupant marché, arbitrages, chaîne et preuves | `dossier/DOSSIER-ARGANIA.docx` |
| [`marche/`](marche/ETUDE-MARCHE.md) | Étude de marché sourcée et trois arbitrages justifiés : transport, assurance, paiement | `marche/ETUDE-MARCHE.md` |
| [`presentation/`](presentation/index.html) | Support de soutenance, 25 diapositives 16:10 (dont le logigramme du workflow), imprimable en PDF au format du support | `presentation/index.html` |
| [`demonstration/`](demonstration/GUIDE-DEMONSTRATION.md) | Guide de démonstration de 6 minutes, chiffres attendus, questions courantes | `demonstration/GUIDE-DEMONSTRATION.md` |
| [`workflow/`](workflow/README.md) | Workflow automatisé : contrat d'API, statuts, n8n, une fiche par étape | `workflow/README.md` |
| [`video/`](video/README.md) | Vidéo narrée de 7 min 36, 20 séquences habillées, voix neuronale, pad d'ambiance puis montée rythmée et clôture animée « la suite », portrait de l'auteur et dépôt GitHub, et sa chaîne de production | `video/chaine-ia-export.mp4` |
| [`images/`](images) | Six captures d'écran du run nominal et le logigramme du workflow (SVG vectoriel + PNG 3000 × 3804) | `images/logigramme-workflow.svg` |
| [`produit/`](produit/README.md) | Dossier produit : fiche produit, caractéristiques, conditionnement, nomenclature (BOM), visuels | `produit/README.md` |
| [`conformite/`](conformite/README.md) | Table de contrôle du cahier des charges : sept étapes et neuf pièces, reliées aux fichiers du dépôt | `conformite/README.md` |
| [`conformite/PARCOURS-JURY.md`](conformite/PARCOURS-JURY.md) | Feuillet d'une page à imprimer : le cas, les sept étapes, les neuf pièces, trois commandes, cinq chiffres et trois pièges | `conformite/PARCOURS-JURY.md` |
| [`scripts/analyse-kpi.R`](../scripts/analyse-kpi.R) | Analyse R des KPI logistique + graphiques PNG | `scripts/analyse-kpi.R` |
| [`dashboard/`](dashboard/index.html) | Tableau de bord interactif (style Power BI) : KPI, décomposition de la valeur, comparateur nominal / perturbé, chaîne L0–L6, registre filtrable des 18 règles, transport, coûts, risques, journal et livrables | `dashboard/index.html` |
| [`documents/`](documents/index.html) | Bibliothèque publiée avec le site : tous les documents du dépôt classés en sept rubriques (dossier, pièces d'export, livrables, workflow, produit, pilotage, repères visuels). Tous y sont téléchargeables, y compris les versions web allégées du dossier d’export, de l’étude de marché, du rapport, des preuves des journaux et des visuels produit (`optimize-web.py`, originaux intacts dans le dépôt) ; les captures sont servies en PNG 256 couleurs | `documents/index.html` |
| [`dossier-export/`](dossier-export/README.md) | Dossier d'export en 21 pages : catalogue de valeur, marché, arbitrages, coûts, chaîne documentaire en 11 étapes, chronologie, KPI, risques, conformité et annexes (DUM, facture, CMR, liste de colisage, certificat ONSSA) | `dossier-export/DOSSIER-EXPORT-Argania.pdf` |
| [`livrables/`](livrables/README.md) | Huit des neuf pièces du dossier, générées par le moteur (n° 1–7 et 9) : rapport, cartographie, fiches techniques, sept livrables métier L0–L6, datasets, journaux et benchmark. La pièce n° 8, la vidéo, est dans [`video/`](video/README.md) | `livrables/README.md` |

## Lire le support de soutenance

Le support de soutenance et le tableau de bord sont publiés en ligne :

- <https://argania-export-dashboard-y7d9px.freebuff.site/presentation/index.html>
- <https://argania-export-dashboard-y7d9px.freebuff.site/documents/index.html> — la bibliothèque de documents
- <https://argania-export-dashboard-y7d9px.freebuff.site>

En local, servir le dossier `docs` :

```sh
python -m http.server 8099 --directory docs
# puis http://localhost:8099/presentation/index.html
```

Le bouton « Imprimer / PDF » du bandeau produit un PDF au format du support
(297 × 185,6 mm, 16:10), une diapositive par page. À l'impression papier,
choisir « ajuster à la page » pour le ramener au format de la feuille.

Le tableau de bord et le support de soutenance sont servis sans build : leurs 18 règles
et leurs chiffres sont recopiés dans `dashboard/index.html` et
`presentation/index.html`. `bun run check:dashboard` relit le bloc de données du
tableau de bord, aplatit le texte des 25 diapositives, exécute le moteur et échoue si
une règle, un KPI des deux scénarios, une série de graphique, le registre des risques,
le comparateur nominal / perturbé, un montant du support ou la décision du comité
divergent de `src/lib/dataset.ts` et `src/lib/engine.ts`. Il relit aussi la
documentation publiée (`docs/README.md`, `conformite/`, `demonstration/`,
`video/README.md`, `workflow/`, `livrables/README.md` et
`dossier-export/README.md`) et la confronte à ses sources : comptes de règles, d'étapes, de
contrôles, de prompts, d'entrées de journal, de nœuds n8n, de diapositives, de
livrables et de séquences vidéo, ainsi que la durée de la vidéo et du guide.

Après toute retouche de la mise en page du support, `bun run check:impression`
rend ce PDF par Chrome headless et échoue si une page déborde ou garde plus de
30 mm de vide avant son pied de page. L'option `--pdf CHEMIN` applique les mêmes
règles à un PDF déjà rendu (export de la production, PDF de travail) au lieu de
rendre la page source.

## Ordre de lecture conseillé

1. **Étude de marché** — sur quel marché l'opération est construite, et pourquoi ce transport, cette assurance, ce paiement.
2. **Présentation** — la démonstration en 25 diapositives, du marché à la feuille de route.
3. **Guide** — le parcours à jouer en soutenance, avec les chiffres à annoncer et les pièges à éviter.
4. **Workflow** — comment la chaîne devient un processus déclenché, contrôlé et audité.
5. **Fiches d'étape** (`workflow/etapes/L0.md` … `L6.md`) — le détail opérationnel de chaque livrable.
6. **Livrables** (`livrables/README.md`) — le dossier généré : rapport Word/PDF, cartographie, fiches techniques, sept livrables métier, datasets, preuves et benchmark.
7. **Vidéo** — la version commentée, utile quand la démonstration en direct n'est pas possible.

## Règle de vérité

Les **données de marché** de l'étude sont publiques et sourcées, avec leur date et
leur périmètre ; elles donnent des ordres de grandeur, pas une vérité comptable.
Les **données de l'opération** sont en revanche **estimatives et fictives** :
prix, cotations, notes, taux et coûts. Aucun système officiel (PortNet, ADII,
CPNP, ONSSA) n'est connecté, aucune déclaration n'est déposée, aucun paiement ni
contrat d'assurance n'est exécuté. Les documents de ce dossier décrivent une
préparation, pas une conformité.
