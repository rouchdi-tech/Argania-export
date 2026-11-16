# Vidéo explicative — comment elle est fabriquée

`chaine-ia-import-export.mp4` — **5 min 22**, 1920 × 1080, H.264 + AAC, voix
féminine de synthèse française (Microsoft Hortense) normalisée à −16 LUFS,
sous-titres dans `sous-titres.srt`.

**Aucune capture d'écran** : les quinze séquences sont dessinées par ffmpeg
(typographie, chiffres, filets), puis animées par un zoom lent et des fondus.

| Temps | Séquence |
| --- | --- |
| 00:00 | Accroche — douze cents flacons quittent l'atelier |
| 00:19 | Le coût du désordre — 16 h, 6 %, 0 contrôle |
| 00:42 | L'étude de marché — 526 t exportées, 37 % pour la France |
| 01:09 | L'opération — 28 800 €, 2 331 kg, 7 livrables |
| 01:31 | La règle du jeu — règles, IA bornée, humain |
| 01:53 | Les sept étapes et leurs chiffres |
| 02:15 | L0 — sourcing : 93,5 / 84,1 / 62,7 |
| 02:35 | L1 et L3 — 312 480 MAD, 12/16 champs |
| 02:57 | L2 et L4 — −117 €, 17,8 h de retard |
| 03:16 | Les trois arbitrages — transport, assurance, paiement |
| 03:47 | L5 et L6 — 50,2 % de marge, 81,3 % couvert |
| 04:08 | Le garde-fou — 110 %, blocage |
| 04:30 | L'automatisation — 17 nœuds, 7 garde-fous |
| 04:50 | La preuve — 18 règles, 26 entrées, < 1 s |
| 05:04 | Conclusion — des règles, une IA bornée, un humain |

## Chaîne de production

```
script.json ──► tts.ps1 (voix fr-FR) ──► narration/*.wav
                                              │
render-scenes.py (ffmpeg) ──► stills/scene-01…15.png
                                              │
                                        build.py (ffmpeg)
                                              │
                        chaine-ia-import-export.mp4 + sous-titres.srt
```

1. **`script.json`** — les quinze séquences : identifiant, titre, texte parlé,
   numéro de séquence. Les nombres sont écrits en toutes lettres pour que la
   synthèse les prononce correctement ; aucun sigle, aucun symbole.
2. **`tts.ps1`** — Windows Speech API, voix `Microsoft Hortense Desktop`,
   un WAV 22 kHz mono par séquence (298 s de parole).
3. **`render-scenes.py`** — dessine chaque séquence en 1920 × 1080 avec les
   filtres ffmpeg (`drawtext`, `drawbox`) : fonds, filets, gros chiffres. Les
   textes passent par des fichiers (`textfile=`) pour éviter tout problème
   d'échappement et d'accents.
4. **`build.py`** — applique un zoom lent (`zoompan`) et des fondus, normalise
   le son (`loudnorm`), ajoute les respirations, assemble, puis écrit les
   sous-titres et `durees.json`.

## Reconstruire

```sh
# 1. les visuels (nécessite .tools/bin/ffmpeg.exe)
python docs/video/render-scenes.py

# 2. la voix
powershell -ExecutionPolicy Bypass -File docs/video/tts.ps1

# 3. le montage
python docs/video/build.py
```

Récupération de ffmpeg, si `.tools/` est vide :

```sh
mkdir -p .tools && curl -L -o .tools/ffmpeg.zip \
  https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip
cd .tools && unzip -q ffmpeg.zip && mv ffmpeg-*/* . && cd ..
```

`narration/`, `stills/` et `tmp/` sont des intermédiaires ignorés par Git ;
seuls le MP4, le SRT, le script et les programmes sont versionnés.

## Ce que la vidéo ne fait pas

- La voix est synthétique : elle lit un texte écrit, elle n'improvise rien.
- Les séquences sont des images fixes animées (zoom, fondus), pas une capture
  d'usage : aucun clic, aucune navigation n'est filmée.
- Les chiffres sont ceux du jeu nominal, sauf la séquence « garde-fou » qui
  montre le blocage du scénario perturbé.
- Les données de marché sont publiques et sourcées (voir
  [`../etude-marche/ETUDE-MARCHE.md`](../etude-marche/ETUDE-MARCHE.md)) ; les
  coûts de transport, d'assurance et de paiement sont des estimations du jeu de
  test, pas des cotations réelles.
- Aucune donnée n'est réelle : voir les limites du README principal.
