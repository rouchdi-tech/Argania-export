# Visuels produit — prompts et reproduction

Les 5 images du dossier sont générées par IA (Pollinations, modèle `flux`,
aucune clé requise) puis recadrées de 48 px en bas pour retirer la signature du
service. Le script `scripts/gen-produit-images.py` reproduit l'ensemble.

| Fichier | Modèle | Graine | Prompt |
| --- | --- | --- | --- |
| `01-flacon-produit.png` | flux | 4242 | packshot d'un flacon cosmétique de 100 ml en verre ambré foncé avec bouchon compte-gouttes noir, étiquette blanche vierge sans texte, huile d'argan dorée visible, fond beige chaud, lumière studio douce |
| `02-etiquette-detail.png` | flux | 4243 | macro de l'étiquette vierge crème d'un flacon d'huile ambré, papier non couché texturé, sans texte ni lettre, goutte d'huile d'argan brillante coulant sur le verre, lumière de fenêtre |
| `03-carton-12-flacons.png` | flux | 501 | carton d'expédition kraft à rabats ouverts, grille carton contenant douze flacons en verre ambré, vue de dessus à 45°, table d'emballage, lumière naturelle |
| `04-palette-expedition.png` | flux | 4245 | palette en bois chargée de cartons kraft filmés, étiquettes logistiques vierges, entrepôt d'export, lumière froide |
| `05-huile-texture.png` | flux | 4246 | macro extrême d'une goutte d'huile d'argan dorée tombant d'une pipette en verre dans une coupelle, lumière de contre-jour, fond sombre |

Régénération :

```sh
python scripts/gen-produit-images.py            # visuels manquants
python scripts/gen-produit-images.py --force    # tout régénérer
python scripts/gen-produit-images.py --only 01-flacon-produit
```

Note : les images sont des visuels d'illustration générés par IA ; elles ne
représentent pas le produit réel et ne portent volontairement aucun texte ni
aucune marque. Toute utilisation marketing doit être remplacée par des
photographies du produit réel.