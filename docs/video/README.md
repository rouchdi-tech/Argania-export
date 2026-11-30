# Vidéo explicative — comment elle est fabriquée

`chaine-ia-export.mp4` — **7 min 36**, 1920 × 1080 à 30 i/s, H.264 + AAC
stéréo 48 kHz, sous-titres dans `sous-titres.srt`.

- **Voix** : neuronale française `fr-FR-DeniseNeural` (Microsoft Edge TTS),
  débit ralenti de 4 %, hauteur abaissée de 2 Hz, normalisée à −16 LUFS,
  avec un léger nettoyage (coupe-bas, présence à 3,2 kHz, compression douce).
- **Image** : vingt séquences dessinées par ffmpeg (typographie, chiffres,
  filets) sur **cadrage fixe** — aucun zoom animé, qui faisait vibrer le texte
  d'une image à l'autre —, habillage commun (en-tête marque + auteur, pied de
  page numéroté) et **fondu par le noir de 0,6 s** entre chaque séquence.
  La séquence « Les pièces du dossier » pose les cinq annexes réelles du
  dossier d'export (DUM, facture, CMR, colisage, certificat ONSSA).
- **Clôture animée** : les dix dernières secondes sont une animation dessinée
  image par image par ffmpeg (`drawtext` / `drawbox`, sans montage externe) :
  « La suite · NEXT » apparaît, les deux lignes montent en fondu, un filet se
  trace, le détail puis l'adresse du dépôt arrivent, et une barre se remplit
  jusqu'au noir. Aucun redimensionnement d'image : le texte ne tremble pas.
  Elle est muette, portée par la montée musicale qui atteint son sommet à son
  entrée puis tient jusqu'au fondu final.
- **Auteur** : portrait détouré en 3:4 (`assets/auteur.png`) à l'ouverture et à
  la clôture, encadré d'un filet fin.
- **Musique** : pad d'ambiance généré localement (quatre accords, boucle de
  40 s), mixé à 24 dB sous la voix (−40 LUFS contre −16 LUFS), avec fondu
  d'entrée. Sur les trois derniers plans, il laisse place à une **montée
  rythmée à 116 BPM** (grosse caisse, basse, arpège clair, souffle de mesure)
  en crescendo : la clôture annonce la suite du projet et donne envie de
  suivre son évolution. Aucun échantillon externe, donc aucune question de
  droits.
- **Ouverture / clôture** : « Bonjour » et présentation de l'auteur au début,
  « Merci — à bientôt » avec l'adresse du dépôt GitHub où le code, les données
  et les livrables sont organisés, puis dix secondes d'animation « La suite ·
  NEXT » : la prochaine version s'écrit déjà. La clôture s'ouvre sur la
  séquence « Amélioration continue » (ce qui est stable, ce qu'on ajuste, ce
  qui vient), portée par la montée musicale.

## Sommaire

| Temps | Séquence |
| --- | --- |
| 00:00 | Bonjour — présentation de l'auteur |
| 00:23 | Accroche — douze cents flacons quittent l'atelier |
| 00:41 | Le coût du désordre — 16 h, 6 %, 0 contrôle |
| 01:04 | L'étude de marché — 526 t exportées, 37 % pour la France |
| 01:30 | L'opération — 28 800 €, 2 331 kg, 7 livrables |
| 01:50 | La règle du jeu — règles, IA bornée, humain |
| 02:11 | Les sept étapes et leurs chiffres |
| 02:31 | L0 — sourcing : 93,5 / 84,1 / 62,7 |
| 02:51 | L1 et L3 — 312 480 MAD, 12/16 champs |
| 03:12 | L2 et L4 — −117 €, 17,8 h de retard |
| 03:29 | Les trois arbitrages — transport, assurance, paiement |
| 04:00 | L5 et L6 — 50,2 % de marge, 81,3 % couvert |
| 04:19 | Le garde-fou — 110 %, blocage |
| 04:39 | L'automatisation — 17 nœuds, 7 garde-fous |
| 04:54 | La preuve — 18 règles, 26 entrées, < 1 s |
| 05:11 | Les pièces du dossier — DUM, facture, CMR, colisage, certificat ONSSA |
| 05:36 | Conclusion — des règles, une IA bornée, un humain |
| 05:53 | Documentation et dépôt — dossier, étude, guide, 25 diapositives |
| 06:16 | Amélioration continue — ce qui est stable, ce qu'on ajuste, ce qui vient |
| 06:53 | Merci — à bientôt, dépôt GitHub |
| 07:26 | La suite — NEXT (animation de clôture, sans voix) |

## Chaîne de production

```
script.json ──► tts.py (voix neuronale) ──► narration/*.mp3
                                                │
render-scenes.py (ffmpeg) ──► stills/scene-01…20.png
                                                │
                                          build.py (ffmpeg)
                                                │
                          chaine-ia-export.mp4 + sous-titres.srt
```

1. **`script.json`** — les vingt séquences : identifiant, titre, texte parlé,
   scène, voix et débit. Les nombres sont écrits en toutes lettres pour que la
   synthèse les prononce correctement ; les phrases restent courtes.
2. **`tts.py`** — `edge-tts`, voix `fr-FR-DeniseNeural`, un MP3 par séquence
   (432 s de parole au total). Trois tentatives par séquence en cas de réseau.
   `tts.ps1` reste disponible en secours hors ligne (voix Windows historique,
   qualité moindre).
3. **`render-scenes.py`** — dessine chaque séquence en 1920 × 1080 avec les
   filtres ffmpeg (`drawtext`, `drawbox`) : fonds, filets, gros chiffres, plus
   l'habillage commun et la pagination (numérotée selon l'ordre de la vidéo,
   lu dans `script.json`). Les textes passent par des fichiers (`textfile=`)
   pour éviter tout problème d'échappement et d'accents.
4. **`build.py`** — dessine l'animation de clôture (`make_outro_anim`),
   assemble les séquences par fondus au noir (`xfade` / `acrossfade`, 0,6 s),
   génère la musique (pad puis montée à 116 BPM maintenue jusqu'à la fin), la
   mixe sous la voix, puis écrit les sous-titres et `durees.json`. Les segments
   déjà rendus sont réutilisés si leurs sources n'ont pas changé.

## Reconstruire

```sh
python -m pip install edge-tts
python docs/video/render-scenes.py   # les visuels (nécessite .tools/bin/ffmpeg.exe)
python docs/video/tts.py             # la voix neuronale
python docs/video/build.py           # le montage + la musique
```

Récupération de ffmpeg, si `.tools/` est vide :

```sh
mkdir -p .tools && curl -L -o .tools/ffmpeg.zip \
  https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip
cd .tools && unzip -q ffmpeg.zip && mv ffmpeg-*/* . && cd ..
```

`narration/`, `stills/` et `tmp/` sont des intermédiaires ignorés par Git ;
seuls le MP4, le SRT, `script.json`, `durees.json` (minutages produits par
`build.py`, source des tableaux de ce fichier et du guide), le portrait
(`assets/auteur.png`) et les programmes sont versionnés.

## Version web publiée

Le tableau de bord en ligne (`docs/dashboard/`) intègre un lecteur qui pointe
sur une copie allégée de la vidéo : `docs/dashboard/video/chaine-ia-export-v3.mp4`
(2,9 Mo, 1280 × 720, H.264 + AAC mono, en-tête `moov` en tête pour démarrer
avant la fin du téléchargement), avec l'affiche `video/affiche.jpg`.

Sites plafonne l'upload d'un site entier à 10 Mio : le MP4 source (18,6 Mo) ne
peut pas être publié tel quel, et la copie web doit elle-même rester légère pour
laisser la place à la bibliothèque de documents. La piste audio (voix narrée)
occupe à elle seule près de la moitié du poids : c'est elle qui fixe le plancher,
d'où le 720p et l'audio mono à 24 kbit/s. Pour régénérer la copie web après une
nouvelle version :

```sh
.tools/bin/ffmpeg.exe -i docs/video/chaine-ia-export.mp4 \
  -vf "fps=24,scale=1280:-2:flags=lanczos" \
  -c:v libx264 -preset slow -crf 40 -pix_fmt yuv420p \
  -c:a aac -b:a 24k -ac 1 -movflags +faststart \
  docs/dashboard/video/chaine-ia-export-v3.mp4
.tools/bin/ffmpeg.exe -ss 6 -i docs/video/chaine-ia-export.mp4 \
  -frames:v 1 -vf scale=1280:-2 docs/dashboard/video/affiche.jpg
```

Le nom de fichier change à chaque réencodage (`-v2`, `-v3`…) : la section
« Cache » plus bas explique pourquoi c'est obligatoire.

Le worker du site (`livrables/build/sites/worker.js`) rétablit les requêtes
`Range` que le stockage statique n'annonce pas : sans elles, le navigateur
déclare la vidéo non déplaçable et le curseur revient au début. Ce comportement
est couvert par `livrables/build/sites/test-range.mjs`.

Tout ce qui est servi sous `/video/` reçoit
`Cache-Control: public, max-age=31536000, immutable` : le lecteur ne
télécharge plus 2,9 Mo à chaque visite. Conséquence à connaître : pour
remplacer la vidéo en ligne, il faut lui donner un **nouveau nom de fichier**
(et mettre à jour le lien de `docs/dashboard/index.html`), sinon les
navigateurs continuent d'afficher la version mise en cache pendant un an.

## Ce que la vidéo ne fait pas

- La voix est synthétique : elle lit un texte écrit, elle n'improvise rien.
- Les séquences sont des images fixes (aucun mouvement de caméra, seulement
  les fondus), pas une capture d'usage : aucun clic, aucune navigation n'est
  filmée.
- La musique est un pad généré par le script, sans échantillon externe ni
  question de droits.
- Les chiffres sont ceux du jeu nominal, sauf la séquence « garde-fou » qui
  montre le blocage du scénario perturbé.
- Les données de marché sont publiques et sourcées (voir
  [`../marche/ETUDE-MARCHE.md`](../marche/ETUDE-MARCHE.md)) ; les
  coûts de transport, d'assurance et de paiement sont des estimations du jeu de
  test, pas des cotations réelles.
- Données estimatives et fictives (dossier de préparation, non conformité).
