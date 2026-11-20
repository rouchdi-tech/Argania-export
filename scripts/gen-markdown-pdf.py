#!/usr/bin/env python3
"""Convertit un fichier Markdown en PDF via Chrome headless.

Usage :
  python scripts/gen-markdown-pdf.py --input docs/marche/ETUDE-MARCHE.md --output docs/marche/ETUDE-MARCHE.pdf
  python scripts/gen-markdown-pdf.py   # génère les deux PDFs documentés
"""

import argparse
import html
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHROME = os.environ.get("CHROME_BIN", r"C:/Program Files/Google/Chrome/Application/chrome.exe")


def inline(s):
    # escape first
    s = html.escape(s)
    # inline code
    s = re.sub(r"`([^`]+)`", lambda m: "<code>" + m.group(1) + "</code>", s)
    # bold
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    # italic
    s = re.sub(r"\*(.+?)\*", r"<em>\1</em>", s)
    # links
    s = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', s)
    return s


def convert(md_text):
    lines = md_text.split("\n")
    out = []
    i = 0
    n = len(lines)
    title = "Document"

    def flush_paragraph(buf):
        if buf:
            out.append("<p>" + " ".join(inline(x.strip()) for x in buf) + "</p>")
            buf.clear()

    para = []

    while i < n:
        line = lines[i]
        stripped = line.strip()

        # fenced code block
        if stripped.startswith("```"):
            flush_paragraph(para)
            lang = stripped[3:].strip()
            code_lines = []
            i += 1
            while i < n and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            i += 1
            code = html.escape("\n".join(code_lines))
            out.append("<pre><code>" + code + "</code></pre>")
            continue

        # blank line
        if stripped == "":
            flush_paragraph(para)
            i += 1
            continue

        # heading
        m = re.match(r"^(#{1,6})\s+(.*)$", stripped)
        if m:
            flush_paragraph(para)
            level = len(m.group(1))
            text = inline(m.group(2).strip())
            if level == 1 and title == "Document":
                title = re.sub(r"<[^>]+>", "", text)
            out.append(f"<h{level}>{text}</h{level}>")
            i += 1
            continue

        # horizontal rule
        if re.match(r"^(-{3,}|\*{3,}|_{3,})$", stripped):
            flush_paragraph(para)
            out.append("<hr/>")
            i += 1
            continue

        # blockquote
        if stripped.startswith(">"):
            flush_paragraph(para)
            bq = []
            while i < n and lines[i].strip().startswith(">"):
                bq.append(lines[i].strip().lstrip(">").strip())
                i += 1
            out.append("<blockquote>" + " ".join(inline(x) for x in bq) + "</blockquote>")
            continue

        # table
        if "|" in stripped and i + 1 < n and re.match(r"^\s*\|?[\s\-:|]+\|?\s*$", lines[i + 1].strip()):
            flush_paragraph(para)
            # header
            header = [c.strip() for c in stripped.strip("|").split("|")]
            i += 2  # skip separator
            rows = []
            while i < n and "|" in lines[i].strip() and lines[i].strip() != "":
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            html_table = "<table><thead><tr>" + "".join("<th>" + inline(c) + "</th>" for c in header) + "</tr></thead><tbody>"
            for r in rows:
                html_table += "<tr>" + "".join("<td>" + inline(c) + "</td>" for c in r) + "</tr>"
            html_table += "</tbody></table>"
            out.append(html_table)
            continue

        # unordered list
        m = re.match(r"^(\s*)([-*+])\s+(.*)$", line)
        if m:
            flush_paragraph(para)
            indent = len(m.group(1))
            # collect
            items = []
            while i < n:
                mm = re.match(r"^(\s*)([-*+])\s+(.*)$", lines[i])
                if not mm or (mm.group(1) == "" and len(items) > 0 and not lines[i].startswith(" ")):
                    # allow top-level only consecutive
                    pass
                if not mm:
                    break
                items.append((mm.group(1), mm.group(3)))
                i += 1
                # stop if next line not list-ish
                if i < n and not re.match(r"^(\s*)([-*+])\s+", lines[i]) and lines[i].strip() != "":
                    break
            # simple render: group by indent
            # Build nested structure manually is complex; render flat ul with indentation via class
            out.append("<ul>")
            for ind, text in items:
                out.append("<li>" + inline(text) + "</li>")
            out.append("</ul>")
            continue

        # ordered list
        m = re.match(r"^(\s*)(\d+)\.\s+(.*)$", line)
        if m:
            flush_paragraph(para)
            items = []
            while i < n and re.match(r"^(\s*)(\d+)\.\s+(.*)$", lines[i]):
                mm = re.match(r"^(\s*)(\d+)\.\s+(.*)$", lines[i])
                items.append(mm.group(3))
                i += 1
                if i < n and not re.match(r"^(\s*)(\d+)\.\s+", lines[i]) and lines[i].strip() != "":
                    break
            out.append("<ol>")
            for text in items:
                out.append("<li>" + inline(text) + "</li>")
            out.append("</ol>")
            continue

        para.append(line)
        i += 1

    flush_paragraph(para)

    body = "\n".join(out)
    css = """
    body { font-family: "Georgia", "Times New Roman", serif; font-size: 10.5pt; line-height: 1.55; color: #1e1b2e; margin: 0; }
    h1 { color: #742774; font-size: 20pt; margin-top: 0; border-bottom: 2px solid #742774; padding-bottom: 6px; }
    h2 { color: #4a1950; font-size: 14pt; margin-top: 18px; }
    h3 { color: #4a1950; font-size: 12pt; margin-top: 14px; }
    h4, h5, h6 { color: #4a1950; font-size: 11pt; margin-top: 12px; }
    p { margin: 8px 0; text-align: justify; }
    ul, ol { margin: 8px 0 8px 22px; }
    li { margin: 3px 0; }
    table { border-collapse: collapse; width: 100%; margin: 10px 0; font-size: 9.5pt; }
    th, td { border: 1px solid #d9d6e3; padding: 5px 7px; vertical-align: top; }
    th { background: #ede7f3; color: #4a1950; font-weight: bold; }
    tr:nth-child(even) td { background: #faf9fc; }
    code { font-family: "Consolas", "Courier New", monospace; font-size: 9pt; background: #f3f1f7; padding: 1px 4px; border-radius: 3px; }
    pre { background: #f3f1f7; border: 1px solid #d9d6e3; padding: 10px; border-radius: 4px; overflow-x: auto; font-size: 9pt; }
    pre code { background: none; padding: 0; }
    blockquote { border-left: 3px solid #742774; margin: 10px 0; padding: 6px 14px; color: #4a1950; background: #faf9fc; }
    a { color: #3b6fd4; text-decoration: none; }
    hr { border: none; border-top: 1px solid #d9d6e3; margin: 16px 0; }
    @page { size: A4; margin: 20mm 18mm; @bottom-center { content: counter(page) " / " counter(pages); font-size: 8pt; color: #6b6b7b; } }
    """
    html_doc = f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>{html.escape(title)}</title>
<style>{css}</style>
</head>
<body>
{body}
</body>
</html>"""
    return html_doc, title


def make_pdf(md_path, pdf_path):
    md_text = Path(md_path).read_text(encoding="utf-8")
    html_doc, title = convert(md_text)
    tmp_dir = ROOT / ".tmp" / "mdpdf"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    html_file = tmp_dir / (Path(md_path).stem + ".html")
    html_file.write_text(html_doc, encoding="utf-8")

    win_html = str(html_file).replace("\\", "/")
    # ensure drive letter form
    if not win_html.startswith("/"):
        pass
    win_pdf = str(Path(pdf_path)).resolve().as_posix() if False else str((ROOT / pdf_path).resolve()) if not Path(pdf_path).is_absolute() else str(Path(pdf_path).resolve())
    # Build windows-style path for chrome
    win_pdf = str(Path(pdf_path).resolve() if Path(pdf_path).is_absolute() else (ROOT / pdf_path).resolve()).replace("\\", "/")

    cmd = [
        CHROME,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        f"--print-to-pdf={win_pdf}",
        f"file:///{win_html}",
    ]
    subprocess.run(cmd, check=True, capture_output=True)
    print(f"Écrit : {pdf_path}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", help="Fichier Markdown source")
    parser.add_argument("--output", help="Fichier PDF de sortie")
    args = parser.parse_args()

    if args.input and args.output:
        make_pdf(args.input, args.output)
        return

    # default: generate the two documented PDFs
    targets = [
        ("docs/marche/ETUDE-MARCHE.md", "docs/marche/ETUDE-MARCHE.pdf"),
        ("docs/demonstration/GUIDE-DEMONSTRATION.md", "docs/demonstration/GUIDE-DEMONSTRATION.pdf"),
    ]
    for src, dst in targets:
        make_pdf(src, dst)


if __name__ == "__main__":
    main()
