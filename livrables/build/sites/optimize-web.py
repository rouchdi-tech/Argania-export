"""Allège un fichier du dépôt pour sa copie web, sans toucher à l'original.

Le dépôt garde les originaux pleine qualité (rapport imprimable, visuels
1280 × 720, Word modifiable). Seules les copies publiées sous
``/documents/fichiers/`` passent par ce script, pour tenir sous le plafond de
10 Mio imposé par Sites.

    python livrables/build/sites/optimize-web.py image <src.png> <dst.jpg> [largeur] [qualité]
    python livrables/build/sites/optimize-web.py png   <src.png> <dst.png> [couleurs]
    python livrables/build/sites/optimize-web.py pdf   <src.pdf> <dst.pdf> [largeur] [qualité]
    python livrables/build/sites/optimize-web.py docx  <src.docx> <dst.docx> [largeur] [couleurs]

- ``image`` : réencode en JPEG progressif, largeur plafonnée ;
- ``png``   : quantifie une capture en 256 couleurs, mêmes dimensions et même
  nom (gain de 40 à 60 % sur les captures d'interface, sans écart visible) ;
- ``pdf``   : réduit et réencode les images intégrées en JPEG, le texte reste
  vectoriel et sélectionnable ;
- ``docx``  : réduit et quantifie les images de ``word/media/`` en PNG (même
  nom, même type), puis recompresse l'archive.

Aucune dépendance n'est installée : PyMuPDF et Pillow sont déjà présents.
"""
from __future__ import annotations

import io
import os
import sys
import zipfile

import pymupdf
from PIL import Image

Image.MAX_IMAGE_PIXELS = None


def _shrink(img: Image.Image, max_width: int) -> Image.Image:
    if img.width > max_width:
        h = max(1, round(img.height * max_width / img.width))
        img = img.resize((max_width, h), Image.LANCZOS)
    return img


def to_jpeg(img: Image.Image, max_width: int, quality: int) -> bytes:
    img = _shrink(img.convert("RGB"), max_width)
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
    return buf.getvalue()


def do_image(src: str, dst: str, max_width: int = 1280, quality: int = 82) -> None:
    with Image.open(src) as im:
        data = to_jpeg(im, max_width, quality)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst, "wb") as fh:
        fh.write(data)


def do_png(src: str, dst: str, colors: int = 256) -> None:
    with Image.open(src) as im:
        im = im.convert("RGB").quantize(
            colors=colors, method=Image.Quantize.MEDIANCUT,
            dither=Image.Dither.FLOYDSTEINBERG)
        buf = io.BytesIO()
        im.save(buf, "PNG", optimize=True)
    data = buf.getvalue()
    if os.path.getsize(src) <= len(data):
        if os.path.abspath(src) != os.path.abspath(dst):
            with open(dst, "wb") as fh:
                fh.write(open(src, "rb").read())
        return
    with open(dst, "wb") as fh:
        fh.write(data)


def do_pdf(src: str, dst: str, max_width: int = 1600, quality: int = 82) -> None:
    doc = pymupdf.open(src)
    seen: set[int] = set()
    for page in doc:
        for info in page.get_images(full=True):
            xref = info[0]
            if xref in seen:
                continue
            seen.add(xref)
            try:
                raw = doc.extract_image(xref)
            except Exception:
                continue
            try:
                with Image.open(io.BytesIO(raw["image"])) as im:
                    data = to_jpeg(im, max_width, quality)
            except Exception:
                continue
            if len(data) < len(raw["image"]):
                try:
                    page.replace_image(xref, stream=data)
                except Exception:
                    continue
    try:
        doc.subset_fonts()
    except Exception:
        pass
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    doc.save(dst, garbage=4, deflate=True, deflate_images=True,
             deflate_fonts=True, clean=True)
    doc.close()


def do_docx(src: str, dst: str, max_width: int = 1600, colors: int = 256) -> None:
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with zipfile.ZipFile(src) as zin, \
            zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename.startswith("word/media/") and item.filename.lower().endswith(".png"):
                try:
                    with Image.open(io.BytesIO(data)) as im:
                        im = _shrink(im.convert("RGB"), max_width)
                        im = im.quantize(colors=colors, method=Image.Quantize.MEDIANCUT,
                                         dither=Image.Dither.FLOYDSTEINBERG)
                        buf = io.BytesIO()
                        im.save(buf, "PNG", optimize=True)
                        if buf.tell() < len(data):
                            data = buf.getvalue()
                except Exception:
                    pass
            info = zipfile.ZipInfo(item.filename, date_time=item.date_time)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = item.external_attr
            zout.writestr(info, data)


def main(argv: list[str]) -> int:
    if len(argv) < 4:
        print(__doc__)
        return 2
    kind, src, dst = argv[1], argv[2], argv[3]
    nums = [int(x) for x in argv[4:]]
    if not os.path.isfile(src):
        print(f"ERREUR: source introuvable : {src}", file=sys.stderr)
        return 1
    before = os.path.getsize(src)
    if kind == "image":
        do_image(src, dst, *nums)
    elif kind == "png":
        do_png(src, dst, *nums)
    elif kind == "pdf":
        do_pdf(src, dst, *nums)
    elif kind == "docx":
        do_docx(src, dst, *nums)
    else:
        print(f"ERREUR: type inconnu {kind}", file=sys.stderr)
        return 2
    after = os.path.getsize(dst)
    pct = 100 * (1 - after / before) if before else 0
    print(f"  · {os.path.basename(dst)} : {before} → {after} o (−{pct:.0f} %)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
