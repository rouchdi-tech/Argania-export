# Visuels produit — prompts et reproduction

Les 6 images du dossier sont des illustrations photoréalistes générées par IA
(Pollinations, modèle `flux`, aucune clé requise) puis recadrées de 48 px en bas
pour retirer la signature du service. Ce ne sont **pas** des photographies réelles
du produit. Le script `scripts/gen-produit-images.py` reproduit l'ensemble.
Style : photographie marketing haut de gamme, touche marocaine (zellige, laiton,
argan, terracotta, riad).

Les flacons portent une étiquette décorative (emblème mandala + texte décoratif
non lisible) pour simuler un vrai marquage produit ; le générateur IA ne rend
pas de texte lisible, donc aucune mention commerciale réelle n'apparaît.

| Fichier | Modèle | Graine | Prompt |
| --- | --- | --- | --- |
| `01-flacon-hero.png` | flux | 9101 | packshot premium d'un flacon compte-gouttes en verre ambré de 100 ml posé sur un carreau de zellige bleu et blanc, entouré de noix d'argan et d'un plateau en laiton marocain, lumière dorée de golden hour, ombres douces, faible profondeur de champ, campagne cosmétique de luxe |
| `02-etiquette-detail.png` | flux | 9102 | macro d'un flacon en verre ambré d'huile d'argan, une goutte dorée sur le verre, lumière de fenêtre, fond chaud avec bokeh |
| `03-rituel-argan.png` | flux | 9103 | flacon compte-gouttes en verre ambré d'huile d'argan au centre sur un carreau de zellige, lumière dorée chaude, photographie beauté premium |
| `04-packaging.png` | flux | 9104 | vue de dessus d'un carton kraft ouvert avec douze flacons en verre ambré à compte-gouttes en grille, sur un carreau de zellige, lumière naturelle douce, emballage d'export de luxe |
| `05-palette-expedition.png` | flux | 7005 | entrepôt d'export propre, palette en bois chargée de cartons kraft filmés, étiquettes logistiques vierges, sol en béton beige chaud, lumière naturelle douce, photographie logistique professionnelle |
| `06-huile-texture.png` | flux | 8016 | macro extrême d'une goutte d'huile d'argan dorée tombant d'une pipette en verre, l'huile formant une éclaboussure en étoile marocaine à huit branches sur un carreau de zellige en dessous, contre-jour chaud, fond sombre, photographie beauté haut de gamme |

Régénération :

```sh
python scripts/gen-produit-images.py            # visuels manquants
python scripts/gen-produit-images.py --force    # tout régénérer
python scripts/gen-produit-images.py --only 01-flacon-hero
```

Note : les images sont des visuels d'illustration générés par IA ; elles ne
représentent pas le produit réel et ne portent volontairement aucun texte ni
aucune marque. Toute utilisation marketing doit être remplacée par des
photographies du produit réel.