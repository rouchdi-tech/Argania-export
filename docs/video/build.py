"""Assemble la vidéo explicative : narration WAV + captures d'écran → MP4.

Usage : python docs/video/build.py
Prérequis : .tools/bin/ffmpeg.exe (voir docs/video/README.md) et les WAV
produits par docs/video/tts.ps1.
"""

import json
import struct
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
VIDEO = ROOT / "docs" / "video"
TMP = VIDEO / "tmp"
FFMPEG = ROOT / ".tools" / "bin" / "ffmpeg.exe"
FFPROBE = ROOT / ".tools" / "bin" / "ffprobe.exe"

W, H, FPS = 1920, 1080, 30
BG = "0xE9E9EC"
PRE, POST = 0.5, 0.9

# visuel, filtre appliqué avant la mise à l'échelle
VISUALS = {
    "01-cover": (VIDEO / "stills" / "deck-01-slide.png", "crop=1400:875:200:28"),
    "02-cockpit": (VIDEO / "stills" / "screen-cockpit.png", None),
    "03-sourcing": (ROOT / "docs" / "captures" / "02-sourcing.png", "crop=1779:1112:0:1000"),
    "04-perturbe": (VIDEO / "stills" / "raw-perturbe.png", "crop=1779:1112:0:520"),
    "05-douane": (ROOT / "docs" / "captures" / "04-douane.png", None),
    "06-performance": (ROOT / "docs" / "captures" / "05-performance.png", None),
    "07-dossier": (ROOT / "docs" / "captures" / "06-dossier.png", None),
    "08-conclusion": (VIDEO / "stills" / "deck-13-slide.png", "crop=1400:875:200:28"),
}


def wav_duration(path: Path) -> float:
    with wave.open(str(path)) as w:
        return w.getnframes() / w.getframerate()


def run(cmd: list[str]) -> None:
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr[-3000:])
        raise SystemExit(f"ffmpeg a échoué ({proc.returncode}) : {' '.join(cmd[:6])}...")


def srt_time(t: float) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def wrap(text: str, width: int = 68) -> str:
    lines, line = [], ""
    for word in text.split():
        if len(line) + len(word) + 1 > width:
            lines.append(line)
            line = word
        else:
            line = f"{line} {word}".strip()
    if line:
        lines.append(line)
    return "\n".join(lines)


def main() -> None:
    data = json.loads((VIDEO / "script.json").read_text(encoding="utf-8"))
    TMP.mkdir(exist_ok=True)
    segs, cursor = [], 0.0

    for i, seg in enumerate(data["segments"]):
        image, pre_filter = VISUALS[seg["id"]]
        wav = VIDEO / "narration" / f"{seg['id']}.wav"
        voice = wav_duration(wav)
        dur = round(PRE + voice + POST, 3)
        out = TMP / f"{i:02d}.mp4"

        chain = f"[0:v]{pre_filter + ',' if pre_filter else ''}"
        chain += (
            f"scale={W - 192}:{H}:force_original_aspect_ratio=decrease,"
            f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:{BG},"
            f"fade=t=in:st=0:d=0.45,fade=t=out:st={dur - 0.55:.2f}:d=0.55,"
            "setsar=1,format=yuv420p[v];"
        )
        chain += (
            f"[1:a]aresample=44100,pan=stereo|c0=c0|c1=c0,"
            f"adelay={int(PRE * 1000)}|{int(PRE * 1000)},apad,atrim=0:{dur}[a]"
        )

        run([
            str(FFMPEG), "-y", "-loop", "1", "-framerate", str(FPS),
            "-t", str(dur), "-i", str(image), "-i", str(wav),
            "-filter_complex", chain, "-map", "[v]", "-map", "[a]",
            "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "20",
            "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-t", str(dur),
            str(out),
        ])

        segs.append({
            "id": seg["id"],
            "titre": seg["titre"],
            "texte": seg["texte"],
            "debut": round(cursor, 3),
            "fin": round(cursor + dur, 3),
            "video_s": round(voice, 2),
        })
        cursor += dur
        print(f"{seg['id']}  narration {voice:5.1f}s  segment {dur:5.1f}s")

    liste = TMP / "liste.txt"
    liste.write_text(
        "".join(f"file '{(TMP / f'{i:02d}.mp4').as_posix()}'\n" for i in range(len(segs))),
        encoding="utf-8",
    )
    final = VIDEO / "chaine-ia-import-export.mp4"
    run([str(FFMPEG), "-y", "-f", "concat", "-safe", "0", "-i", str(liste),
         "-c", "copy", "-movflags", "+faststart", str(final)])

    (VIDEO / "durees.json").write_text(
        json.dumps({"total_s": round(cursor, 2), "segments": segs}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    cues = []
    for n, seg in enumerate(segs, start=1):
        cues.append(f"{n}\n{srt_time(seg['debut'])} --> {srt_time(seg['fin'])}\n{wrap(seg['texte'])}\n")
    (VIDEO / "sous-titres.srt").write_text("\n".join(cues), encoding="utf-8")

    probe = subprocess.run(
        [str(FFPROBE), "-v", "error", "-show_entries",
         "format=duration,size:stream=codec_name,width,height", "-of", "json", str(final)],
        capture_output=True, text=True,
    )
    print(probe.stdout)
    print(f"vidéo : {final}")


if __name__ == "__main__":
    main()
