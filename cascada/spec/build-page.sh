#!/usr/bin/env bash
# Build the SINGLE self-contained HTML page of the Cascada methodology doc:
# everything (CSS, references) inside one file, ready to be copied into the
# website folder (e.g. source/calcs/cascada-methodology.html). No relative
# assets required; equations render via the MathJax CDN, same convention the
# site uses for its pages.
#
#   ./build-page.sh [output.html]      default: cascada-methodology.html
#
# Requires: pandoc. For the PDF/long-form build use build.sh.
set -euo pipefail
cd "$(dirname "$0")"
OUT="${1:-cascada-methodology.html}"

TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT

pandoc cascada.md \
  --bibliography=refs.bib --csl=chicago-author-date.csl --citeproc \
  --mathjax --standalone --toc --toc-depth=2 \
  --metadata lang=en \
  --include-before-body=doc-header.html \
  --include-after-body=doc-footer.html \
  -o "$TMP/page.html"

python3 - "$TMP/page.html" "$OUT" <<'EOF'
import sys, pathlib, re
src, dst = sys.argv[1], sys.argv[2]
html = pathlib.Path(src).read_text(encoding="utf8")
css  = pathlib.Path("doc-page.css").read_text(encoding="utf8")
mjc  = pathlib.Path("doc-mathjax.html").read_text(encoding="utf8")

# replace pandoc's default <style> block with our site-aligned CSS
html = re.sub(r"<style[\s\S]*?</style>", lambda m: "<style>\n" + css + "\n</style>", html, count=1)
# drop any residual external stylesheet links (self-containment)
html = re.sub(r'<link[^>]*rel="stylesheet"[^>]*>\s*', "", html)
# viewport for mobile
if 'name="viewport"' not in html:
    html = html.replace("</head>", '<meta name="viewport" content="width=device-width, initial-scale=1"> </head>')
# MathJax config must precede the loader script
if "window.MathJax" not in html:
    marker = "src=\"https://cdn.jsdelivr.net/npm/mathjax@3"
    i = html.find(marker)
    if i != -1:
        j = html.rfind("<script", 0, i)
        html = html[:j] + mjc + "\n" + html[j:]
    else:
        html = html.replace("</head>", mjc + "\n</head>", 1)

pathlib.Path(dst).write_text(html, encoding="utf8")
bad = re.findall(r'(?:src|href)="(?!#|/|https?://|mailto:|data:)[^"]+"', html)
print(f"wrote {dst}: {len(html)//1024} KB | relative-asset refs: {bad if bad else 'none'}")
EOF

grep -c 'class="citation"' "$OUT" | sed 's/^/citations rendered: /'
grep -c "window.MathJax" "$OUT" | sed 's/^/mathjax config: /'
