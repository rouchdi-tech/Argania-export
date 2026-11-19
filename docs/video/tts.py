"""Narration de la vidéo avec les voix neuronales Microsoft Edge.

Remplace la voix Windows historique (Hortense) par une voix neuronale
française, nettement plus naturelle : fr-FR-DeniseNeural, débit ralenti de
4 % pour un ton explicatif.

Prérequis : python -m pip install edge-tts
Usage     : python docs/video/tts.py                  (toutes les séquences)
            python docs/video/tts.py 16-merci [...]   (seulement celles-ci)
Sortie    : docs/video/narration/<id>.mp3 (un fichier par séquence)
"""

import asyncio
import json
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
VIDEO = ROOT / "docs" / "video"


async def synth(text: str, voice: str, rate: str, pitch: str, out: Path) -> None:
    com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    await com.save(str(out))


def main() -> None:
    data = json.loads((VIDEO / "script.json").read_text(encoding="utf-8"))
    out_dir = VIDEO / "narration"
    out_dir.mkdir(exist_ok=True)

    voice = data.get("voix", "fr-FR-DeniseNeural")
    rate = data.get("debit", "-4%")
    pitch = data.get("hauteur", "-2Hz")

    choisis = set(sys.argv[1:])
    inconnus = choisis - {seg["id"] for seg in data["segments"]}
    if inconnus:
        raise SystemExit(f"séquence inconnue : {', '.join(sorted(inconnus))}")

    for seg in data["segments"]:
        if choisis and seg["id"] not in choisis:
            continue
        out = out_dir / f"{seg['id']}.mp3"
        for attempt in range(1, 4):
            try:
                asyncio.run(synth(seg["texte"], voice, rate, pitch, out))
                break
            except Exception as exc:  # réseau : on retente deux fois
                if attempt == 3:
                    raise SystemExit(f"échec de la synthèse {seg['id']} : {exc}")
                print(f"  retry {seg['id']} ({attempt})", file=sys.stderr)
        print(f"ok {seg['id']:16} {out.stat().st_size // 1024:4d} Ko  ({voice})")

    print("narration neuronale terminée")


if __name__ == "__main__":
    main()
