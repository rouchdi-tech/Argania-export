"""Assemble la vidéo explicative : séquences rendues + narration + musique.

Prérequis
  1. python docs/video/render-scenes.py   (17 images 1920x1080, via ffmpeg)
  2. python docs/video/tts.py             (une narration MP3 par séquence)
  3. .tools/bin/ffmpeg.exe (voir docs/video/README.md)

Usage : python docs/video/build.py

Montage : fondu par le noir de 0,6 s entre chaque séquence (xfade / acrossfade),
images fixes strictement immobiles (aucun zoom animé : le recadrage image par
image provoquait un tremblement visible), musique d'ambiance générée localement
(pad doux, 40 s bouclées) mixée à bas niveau sous la voix, puis montée rythmée
à 116 BPM en crescendo sur les deux dernières séquences (amélioration continue
et remerciements) pour clore sur l'évolution du projet.
"""

import array
import json
import math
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
PRE, POST = 0.5, 0.8   # silence avant / après chaque phrase
TRANS = 0.6            # durée de la transition entre deux séquences
SR = 48000

# Animation de clôture « la suite », muette puis portée par la musique : elle
# est dessinée image par image (et non collée en image fixe) pour annoncer la
# prochaine version sans ajouter de narration.
OUTRO_SECONDS = 10.0
FONT_DIR = TMP / "fonts"
FONT_BOLD = FONT_DIR / "segoeuib.ttf"
FONT_REG = FONT_DIR / "segoeui.ttf"
FONT_LIGHT = FONT_DIR / "segoeuil.ttf"

# Accords du fond musical (la mineur, fa, do, sol) — 10 s chacun.
CHORDS = [
    (220.00, 261.63, 329.63),
    (174.61, 220.00, 261.63),
    (261.63, 329.63, 392.00),
    (196.00, 246.94, 293.66),
]
BAR = 10.0


def media_duration(path: Path) -> float:
    out = subprocess.run(
        [str(FFPROBE), "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", str(path)],
        capture_output=True, text=True,
    )
    if out.returncode != 0:
        raise SystemExit(f"durée illisible : {path.name}")
    return float(out.stdout.strip())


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


def make_music(path: Path, seconds: float = 40.0) -> None:
    """Pad d'ambiance doux, sans dépendance ni droits : trois sinus par accord,
    attaque et extinction progressives, respiration lente."""
    frames = int(SR * seconds)
    bar_frames = SR * BAR
    buf = array.array("h")
    for n in range(frames):
        t = n / SR
        bar = int(t // BAR) % len(CHORDS)
        local = t - int(t // BAR) * BAR
        env = max(0.0, min(1.0, local / 3.0, (BAR - local) / 3.0)) ** 1.4
        v = 0.0
        for f in CHORDS[bar]:
            v += math.sin(2 * math.pi * f * t)
            v += 0.50 * math.sin(2 * math.pi * f * 1.004 * t + 0.7)
            v += 0.50 * math.sin(2 * math.pi * f * 0.996 * t + 1.9)
            v += 0.22 * math.sin(2 * math.pi * f * 2.0 * t)
        v = v / 9.0 * env * (0.85 + 0.15 * math.sin(2 * math.pi * t / 18.0))
        buf.append(int(max(-1.0, min(1.0, v * 0.5)) * 32767))
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(buf.tobytes())


def make_outro(path: Path, seconds: float = 26.0, crescendo_s: float | None = None) -> None:
    """Montée rythmée et lumineuse pour la fin : kick, charley, basse, arpège
    ascendant et souffle de montée. Tout est synthétisé ici, sans échantillon,
    donc sans question de droits ; le niveau monte jusqu'au point demandé puis
    tient, ce qui laisse la musique au premier plan pendant l'animation finale."""
    bpm = 116.0
    beat = 60.0 / bpm
    bar = beat * 4.0
    # Progression qui monte (la mineur, fa, do, sol), une octave au-dessus du pad.
    chords = [(220.00, 261.63, 329.63), (174.61, 220.00, 261.63),
              (261.63, 329.63, 392.00), (196.00, 246.94, 293.66)]
    roots = [110.00, 87.31, 130.81, 98.00]
    frames = int(SR * seconds)
    rnd_state = [20260114]

    def noise() -> float:
        rnd_state[0] = (1103515245 * rnd_state[0] + 12345) & 0x7FFFFFFF
        return rnd_state[0] / 0x3FFFFFFF - 1.0

    buf = array.array("h")
    for n in range(frames):
        t = n / SR
        bar_i = int(t // bar) % len(chords)
        local = t - int(t // bar) * bar
        chord = chords[bar_i]
        v = 0.0

        # Grosse caisse sur chaque temps : sinus qui descend, amorti court.
        phase = t % beat
        if phase < 0.22:
            f = 46.0 + 96.0 * math.exp(-phase * 34.0)
            v += 0.80 * math.sin(2 * math.pi * f * phase) * math.exp(-phase * 11.0)

        # Charley sur les croches : bruit très court et filtré par l'amorti.
        hat = t % (beat / 2.0)
        if hat < 0.05:
            v += 0.15 * noise() * math.exp(-hat * 85.0)

        # Basse : croches sur la fondamentale de l'accord.
        bass = t % (beat / 2.0)
        v += 0.26 * math.sin(2 * math.pi * roots[bar_i] * t) * math.exp(-bass * 4.5)

        # Arpège ascendant en doubles-croches, timbre clair (harmoniques 2 et 3).
        step = int((t % beat) / (beat / 4.0)) % 4
        note = chord[step % len(chord)] * (2.0 if step == 3 else 1.0)
        arp = t % (beat / 4.0)
        v += (0.20 * math.sin(2 * math.pi * note * t)
              + 0.09 * math.sin(4 * math.pi * note * t)
              + 0.04 * math.sin(6 * math.pi * note * t)) * math.exp(-arp * 8.0)

        # Souffle de montée sur la fin de chaque mesure.
        if local > bar - 0.9:
            v += 0.09 * noise() * ((local - (bar - 0.9)) / 0.9) ** 2

        # Crescendo : le morceau s'ouvre jusqu'au point demandé, puis tient.
        span = crescendo_s if crescendo_s else seconds
        gain = 0.62 + 0.38 * min(1.0, t / max(1.0, span * 0.65))
        v *= gain * 0.62
        buf.append(int(max(-1.0, min(1.0, v)) * 32767))

    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(buf.tobytes())


def make_outro_anim(path: Path, seconds: float = OUTRO_SECONDS) -> None:
    """Animation de clôture (muette) : « la suite » apparaît, un filet se trace,
    une barre se remplit. Chaque mouvement est une interpolation continue de
    position ou de largeur calculée par ffmpeg, jamais un redimensionnement
    d'image : le texte reste net, sans vibration d'une image à l'autre."""
    for font in (FONT_BOLD, FONT_REG, FONT_LIGHT):
        if not font.exists():
            raise SystemExit(
                f"police manquante : {font.name} — lancer d'abord render-scenes.py"
            )

    txt = TMP / "txt-outro"
    txt.mkdir(parents=True, exist_ok=True)

    def textfile(name: str, content: str) -> str:
        target = txt / f"{name}.txt"
        target.write_text(content, encoding="utf-8", newline="\n")
        return target.relative_to(VIDEO).as_posix()

    def draw(x: str, y: float, size: int, color: str, name: str, content: str,
             font: Path = FONT_BOLD, at: float = 0.0, drift: float = 0.0) -> str:
        rise = f"{y}-{drift}*min(1,max(0,(t-{at})/0.8))" if drift else str(y)
        return (
            f"drawtext=fontfile='{font.relative_to(VIDEO).as_posix()}'"
            f":textfile='{textfile(name, content)}'"
            f":fontcolor={color}:fontsize={size}:x={x}:y='{rise}'"
            f":alpha='if(lt(t,{at}),0,min(1,(t-{at})/0.8))'"
            ":expansion=none"
        )

    def bar(x: int, y: int, width: str, height: int, color: str) -> str:
        return f"drawbox=x={x}:y={y}:w='{width}':h={height}:color={color}@1:t=fill"

    chain = [
        # Habillage commun : en-tête, pied, filets (identiques aux séquences).
        bar(96, 94, "1728", 1, "0x33304a"),
        bar(96, 1006, "1728", 1, "0x33304a"),
        draw("96", 50, 22, "0x7d7d8a", "01-header",
             "ARGANIA COSMÉTIQUE  ·  EXP-2026-014", FONT_REG, 0.2),
        draw("w-text_w-96", 50, 22, "0x7d7d8a", "02-auteur",
             "AYMANE ROUCHDI  ·  ENCG SETTAT", FONT_REG, 0.2),
        draw("96", 1024, 20, "0x7d7d8a", "03-pied",
             "Chaîne IA export  ·  projet professionnel 2026", FONT_REG, 0.2),
        draw("w-text_w-96", 1024, 20, "0x7d7d8a", "04-fin", "FIN", FONT_REG, 0.2),
        # Annonce de la suite.
        draw("140", 296, 34, "0xffd166", "05-kicker", "LA SUITE  ·  NEXT",
             FONT_BOLD, 0.35),
        draw("140", 366, 108, "0xf5f5f7", "06-titre", "La prochaine version",
             FONT_BOLD, 0.75, 26),
        draw("140", 496, 108, "0x9d8cff", "07-titre-2", "s'écrit déjà.",
             FONT_BOLD, 1.35, 26),
        # Filet qui se trace, puis le détail et l'adresse du dépôt.
        bar(140, 664, "max(1,min(1640,(t-2.0)*1640/2.4))", 2, "0x33304a"),
        draw("140", 716, 34, "0xb9b9c2", "08-detail",
             "Nouveaux scénarios  ·  nouveaux marchés  ·  chaque écart mesuré",
             FONT_LIGHT, 2.6, 14),
        draw("140", 786, 34, "0xffd166", "09-depot",
             "github.com/rouchdi-tech/Argania-export", FONT_BOLD, 3.3, 14),
        # Barre qui se remplit jusqu'à l'image finale : la suite est en cours.
        bar(140, 884, "max(1,min(1640,(t-0.8)*1640/8.4))", 4, "0x7c5cff"),
    ]

    run([
        str(FFMPEG), "-y", "-v", "error",
        "-f", "lavfi", "-i", f"color=c=0x141026:s={W}x{H}:d={seconds}:r={FPS}",
        "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=stereo:d={seconds}",
        "-vf", ",".join(chain) + ",format=yuv420p",
        "-map", "0:v", "-map", "1:a",
        "-t", str(seconds), "-r", str(FPS),
        "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        path.relative_to(VIDEO).as_posix(),
    ], cwd=VIDEO)


def main() -> None:
    data = json.loads((VIDEO / "script.json").read_text(encoding="utf-8"))
    TMP.mkdir(exist_ok=True)
    segs, durs = [], []

    for i, seg in enumerate(data["segments"]):
        scene = VIDEO / "stills" / f"scene-{int(seg['scene']):02d}.png"
        wav = VIDEO / "narration" / f"{seg['id']}.mp3"
        if not scene.exists():
            raise SystemExit(f"séquence manquante : {scene.name} — lancer render-scenes.py")
        if not wav.exists():
            raise SystemExit(f"narration manquante : {wav.name} — lancer tts.py")

        voice = media_duration(wav)
        dur = round(PRE + voice + POST, 3)
        out = TMP / f"{i:02d}.mp4"

        # Image fixe : aucun zoom animé. Un zoompan sur une image de synthèse
        # arrondit la position à chaque image et fait "vibrer" le texte ; on
        # garde donc un cadrage parfaitement stable, calé sur 1920x1080.
        video_chain = (
            f"[0:v]scale={W}:{H}:flags=lanczos,setsar=1,format=yuv420p[v];"
        )
        # Voix : normalisée, légèrement égalisée pour la clarté, puis calée.
        audio_chain = (
            "[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0,"
            "highpass=f=90,equalizer=f=240:t=q:w=0.9:g=-1.6,"
            "equalizer=f=3200:t=q:w=1.1:g=2.2,"
            "acompressor=threshold=-18dB:ratio=2.6:attack=12:release=200,"
            "loudnorm=I=-16:LRA=10:TP=-1.5,"
            f"adelay={int(PRE * 1000)}|{int(PRE * 1000)},apad,atrim=0:{dur}[a]"
        )

        # Réutilise un segment déjà rendu si ses sources n'ont pas bougé et si
        # le fichier est complet (un rendu interrompu laisse un MP4 tronqué).
        fresh = out.exists() and out.stat().st_mtime >= max(
            scene.stat().st_mtime, wav.stat().st_mtime)
        if fresh:
            try:
                fresh = abs(media_duration(out) - dur) < 0.2
            except SystemExit:
                fresh = False
        if not fresh:
            run([
                str(FFMPEG), "-y", "-v", "error",
                "-loop", "1", "-framerate", str(FPS), "-t", str(dur), "-i", str(scene),
                "-i", str(wav),
                "-filter_complex", video_chain + audio_chain,
                "-map", "[v]", "-map", "[a]",
                "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "17",
                "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                "-t", str(dur), out.relative_to(VIDEO).as_posix(),
            ], cwd=VIDEO)

        segs.append({
            "id": seg["id"],
            "titre": seg["titre"],
            "texte": seg["texte"],
            "scene": seg["scene"],
            "voix_s": round(voice, 2),
        })
        durs.append(dur)
        print(f"{seg['id']:18} voix {voice:5.1f}s   segment {dur:5.1f}s"
              f"{'  (réutilisé)' if fresh else ''}", flush=True)

    # Animation de clôture, après les remerciements : elle n'a pas de voix, elle
    # est portée par la montée musicale et se termine sur le noir.
    anim = TMP / "outro-anim.mp4"
    make_outro_anim(anim)
    durs.append(OUTRO_SECONDS)
    print(f"{'18-outro-anim':18} animation {OUTRO_SECONDS:5.1f}s (sans voix)",
          flush=True)

    total = round(sum(durs) - TRANS * (len(durs) - 1), 3)

    # Musique : pad discret sous la voix, puis montée rythmée sur les trois
    # derniers plans (amélioration continue, remerciements, animation finale).
    # Le crescendo atteint son sommet à l'entrée de l'animation et tient
    # ensuite, pour que la clôture ne s'essouffle pas.
    outro_len = round(sum(durs[-3:]) - 2 * TRANS, 3) if len(durs) >= 3 else 0.0
    crescendo_s = max(1.0, round(outro_len - OUTRO_SECONDS, 3))
    outro_start = round(total - outro_len, 3)
    music = TMP / "musique.wav"
    outro = TMP / "outro.wav"
    make_music(music)
    make_outro(outro, outro_len, crescendo_s)

    # Chaîne de fondus enchaînés : une seule passe, un seul encodage final.
    inputs = [TMP / f"{i:02d}.mp4" for i in range(len(durs) - 1)] + [anim]
    parts, acc = [], durs[0]
    for i in range(1, len(durs)):
        offset = round(acc - TRANS, 3)
        src = "0:v" if i == 1 else f"v{i - 1}"
        parts.append(
            f"[{src}][{i}:v]xfade=transition=fadeblack:duration={TRANS}:offset={offset}[v{i}]"
        )
        acc = round(acc + durs[i] - TRANS, 3)

    # L'animation finale est muette : elle ne passe pas par le fondu enchaîné
    # audio (qui la raccourcissait sans rien ajouter). La chaîne audio s'arrête
    # aux remerciements ; la montée musicale, elle, couvre jusqu'à la fin.
    a_parts, acc = [], durs[0]
    for i in range(1, len(segs)):
        src = "0:a" if i == 1 else f"a{i - 1}"
        a_parts.append(f"[{src}][{i}:a]acrossfade=d={TRANS}:c1=tri:c2=tri[a{i}]")

    mix = (
        f"[{len(durs)}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,"
        f"lowpass=f=1400,aecho=0.8:0.85:120|260:0.22|0.14,"
        f"atrim=0:{total},volume=0.28,"
        f"afade=t=in:st=0:d=2.5,"
        f"afade=t=out:st={max(0.0, outro_start - 1.0):.2f}:d=2.4[mus];"
        f"[{len(durs) + 1}:a]aresample=48000,"
        f"aformat=sample_fmts=fltp:channel_layouts=stereo,"
        f"highpass=f=42,volume=0.62,"
        f"afade=t=in:st=0:d=1.1,"
        f"afade=t=out:st={max(0.0, outro_len - 1.8):.2f}:d=1.8,"
        # La montée est calée sur son début réel : sans ce décalage elle jouait
        # depuis l'image zéro et laissait la fin de la vidéo muette.
        f"adelay={int(round(outro_start * 1000))}|{int(round(outro_start * 1000))}[out];"
        f"[a{len(segs) - 1}][mus][out]amix=inputs=3:duration=longest:normalize=0,"
        f"atrim=0:{total},alimiter=limit=0.95[a]"
    )
    graph = ";".join(parts + a_parts) + ";" + mix
    graph += f";[v{len(durs) - 1}]fade=t=in:st=0:d=0.8,fade=t=out:st={total - 1.2:.2f}:d=1.2,format=yuv420p[v]"

    final = VIDEO / "chaine-ia-export.mp4"
    cmd = [str(FFMPEG), "-y", "-v", "error"]
    for seg_file in inputs:
        cmd += ["-i", seg_file.relative_to(VIDEO).as_posix()]
    cmd += ["-stream_loop", "-1", "-i", music.relative_to(VIDEO).as_posix()]
    cmd += ["-i", outro.relative_to(VIDEO).as_posix()]
    cmd += [
        "-filter_complex", graph,
        "-map", "[v]", "-map", "[a]",
        "-t", str(total), "-r", str(FPS),
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-metadata", "title=Chaîne IA export — Argania Cosmétique (EXP-2026-014)",
        "-metadata", "artist=AYMANE ROUCHDI",
        "-movflags", "+faststart", final.name,
    ]
    run(cmd, cwd=VIDEO)

    # Chronologie : chaque séquence démarre quand le fondu enchaîné commence.
    start, begins = 0.0, []
    for i, d in enumerate(durs):
        begins.append(round(start, 3))
        start += d - TRANS
    entries = []
    for i, s in enumerate(segs):
        entries.append({
            **s,
            "debut": begins[i],
            "fin": round(min(begins[i] + durs[i], total), 3),
        })

    (VIDEO / "durees.json").write_text(
        json.dumps(
            {"total_s": total, "outro_anim_s": OUTRO_SECONDS, "segments": entries},
            ensure_ascii=False, indent=2,
        ),
        encoding="utf-8",
    )

    cues = []
    for n, s in enumerate(entries, start=1):
        a = s["debut"] + 0.35
        b = min(s["fin"] - 0.45, total - 0.2)
        cues.append(f"{n}\n{srt_time(a)} --> {srt_time(b)}\n{wrap(s['texte'])}\n")
    (VIDEO / "sous-titres.srt").write_text("\n".join(cues), encoding="utf-8")

    probe = subprocess.run(
        [str(FFPROBE), "-v", "error", "-show_entries",
         "format=duration,size:stream=codec_name,width,height,channels", "-of", "json",
         final.as_posix()],
        capture_output=True, text=True,
    )
    print(probe.stdout)
    print(f"vidéo : {final}")
    print(f"durée : {total / 60:.2f} min ({total:.1f} s), transitions {TRANS}s")


if __name__ == "__main__":
    main()
