"""Assemble la vidéo explicative : séquences rendues + narration → MP4.

Prérequis
  1. python docs/video/render-scenes.py   (13 images 1920x1080, via ffmpeg)
  2. powershell -File docs/video/tts.ps1  (une narration WAV par séquence)
  3. .tools/bin/ffmpeg.exe (voir docs/video/README.md)

Usage : python docs/video/build.py
"""

import json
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
PRE, POST = 0.6, 1.0  # silence avant / après chaque phrase


def wav_duration(path: Path) -> float:
    with wave.open(str(path)) as w:
        return w.getnframes() / w.getframerate()


def run(cmd: list[str], cwd: Path | None = None) -> None:
    proc = subprocess.run(cmd, capture_output=True, text=True, cwd=cwd)
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr[-2500:])
        raise SystemExit(f"ffmpeg a échoué ({proc.returncode}) : {' '.join(cmd[:6])}…")


def srt_time(t: float) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def wrap(text: str, width: int = 64) -> str:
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
        scene = VIDEO / "stills" / f"scene-{int(seg['scene']):02d}.png"
        wav = VIDEO / "narration" / f"{seg['id']}.wav"
        if not scene.exists():
            raise SystemExit(f"séquence manquante : {scene.name} — lancer render-scenes.py")
        if not wav.exists():
            raise SystemExit(f"narration manquante : {wav.name} — lancer tts.ps1")

        voice = wav_duration(wav)
        dur = round(PRE + voice + POST, 3)
        out = TMP / f"{i:02d}.mp4"

        # Fondu au noir très court entre deux idées, zoom lent pour donner du
        # mouvement à une image fixe (aucune capture d'écran n'est utilisée).
        video_chain = (
            f"[0:v]scale={W}:{H},"
            "zoompan=z='min(1+0.00009*on,1.06)'"
            ":x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
            f":d=1:s={W}x{H}:fps={FPS},"
            f"fade=t=in:st=0:d=0.45,fade=t=out:st={dur - 0.55:.2f}:d=0.55,"
            "format=yuv420p[v];"
        )
        # Normalisation : la voix reste audible et constante d'un segment à l'autre.
        audio_chain = (
            "[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0,"
            "loudnorm=I=-16:LRA=11:TP=-1.5,"
            f"adelay={int(PRE * 1000)}|{int(PRE * 1000)},apad,atrim=0:{dur}[a]"
        )

        run([
            str(FFMPEG), "-y", "-v", "error",
            "-loop", "1", "-framerate", str(FPS), "-t", str(dur), "-i", str(scene),
            "-i", str(wav),
            "-filter_complex", video_chain + audio_chain,
            "-map", "[v]", "-map", "[a]",
            "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "18",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-t", str(dur), out.relative_to(VIDEO).as_posix(),
        ], cwd=VIDEO)

        segs.append({
            "id": seg["id"],
            "titre": seg["titre"],
            "texte": seg["texte"],
            "scene": seg["scene"],
            "debut": round(cursor, 3),
            "fin": round(cursor + dur, 3),
            "voix_s": round(voice, 2),
        })
        cursor += dur
        print(f"{seg['id']:18} voix {voice:5.1f}s   segment {dur:5.1f}s")

    liste = TMP / "liste.txt"
    # Chemins RELATIFS dans la liste : le demuxer concat interprète le « : »
    # d'un chemin absolu Windows (C:) comme un séparateur → erreur « Invalid data ».
    liste.write_text(
        "".join(f"file '{(TMP / f'{i:02d}.mp4').relative_to(VIDEO).as_posix()}'\n" for i in range(len(segs))),
        encoding="utf-8",
    )
    final = VIDEO / "chaine-ia-export.mp4"
    # Ré-encodage (pas de -c copy) : évite le bug des slides (frames figées /
    # discontinuités de timestamps) lors de la concaténation des segments.
    run([str(FFMPEG), "-y", "-v", "error", "-f", "concat", "-safe", "0",
         "-i", liste.as_posix(),
         "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-metadata", "title=Chaîne IA export — Argania Cosmétique (EXP-2026-014)",
         "-metadata", "artist=AYMANE ROUCHDI",
         "-movflags", "+faststart", final.name], cwd=VIDEO)

    (VIDEO / "durees.json").write_text(
        json.dumps({"total_s": round(cursor, 2), "segments": segs}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    cues = [
        f"{n}\n{srt_time(s['debut'])} --> {srt_time(s['fin'])}\n{wrap(s['texte'])}\n"
        for n, s in enumerate(segs, start=1)
    ]
    (VIDEO / "sous-titres.srt").write_text("\n".join(cues), encoding="utf-8")

    probe = subprocess.run(
        [str(FFPROBE), "-v", "error", "-show_entries",
         "format=duration,size:stream=codec_name,width,height", "-of", "json", final.as_posix()],
        capture_output=True, text=True,
    )
    print(probe.stdout)
    print(f"vidéo : {final}")
    print(f"durée : {cursor / 60:.2f} min")


if __name__ == "__main__":
    main()
