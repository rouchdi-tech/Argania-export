# Vidéo explicative — comment elle est fabriquée

`chaine-ia-import-export.mp4` — 3 min 19, 1920 × 1080, H.264 + AAC, voix de
synthèse française (Microsoft Hortense), sous-titres dans `sous-titres.srt`.

| Temps | Chapitre |
| --- | --- |
| 00:00 | Ouverture — l'opération EXP-2026-014 |
| 00:17 | Le cockpit |
| 00:44 | L0 — sourcing scoré |
| 01:15 | Le jeu perturbé et le garde-fou |
| 01:37 | L3 — douane |
| 02:05 | L6 — performance |
| 02:31 | Le dossier de preuves |
| 02:52 | Conclusion — trois priorités |

## Chaîne de production

```
script.json ──► tts.ps1 (SAPI fr-FR) ──► narration/*.wav
                                              │
captures d'écran + diapositives ──────────────┼──► build.py (ffmpeg) ──► .mp4
                                              │                        + .srt
                                         durees.json ──────────────────┘
```

1. **`script.json`** — les huit segments : identifiant, titre, texte parlé,
   visuel associé. Les nombres sont écrits en toutes lettres pour que la
   synthèse les prononce correctement.
2. **`tts.ps1`** — Windows Speech API, voix `Microsoft Hortense Desktop`,
   un WAV 22 kHz mono par segment.
3. **`build.py`** — mesure chaque WAV, recadre le visuel, l'habille en 1920 × 1080
   sur fond clair avec fondu, ajoute un demi-seconde de silence avant et une
   seconde après, encode chaque segment, concatène, puis écrit `sous-titres.srt`
   et `durees.json`.

## Reconstruire

```sh
# 1. la voix (PowerShell, aucun paquet à installer)
powershell -ExecutionPolicy Bypass -File docs/video/tts.ps1

# 2. ffmpeg : binaire local, hors dépôt
mkdir -p .tools && curl -L -o .tools/ffmpeg.zip \
  https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip
cd .tools && unzip -q ffmpeg.zip && mv ffmpeg-*/* . && cd ..

# 3. le montage
python docs/video/build.py
```

Les dossiers `narration/`, `stills/` et `tmp/` sont des intermédiaires ignorés
par Git ; seuls le MP4, le SRT, le script et les deux programmes sont versionnés.

## Ce que la vidéo ne fait pas

- La voix est synthétique : elle lit un texte écrit, elle n'improvise rien.
- C'est un montage d'écrans fixes, pas une capture d'usage réelle : aucun clic
  n'est filmé, les animations de l'application n'apparaissent pas.
- Les chiffres sont ceux du jeu nominal, sauf le segment « jeu perturbé » qui
  montre l'état bloqué.
- Aucune donnée n'est réelle : voir les limites du README principal.
