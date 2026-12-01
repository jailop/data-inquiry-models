#!/usr/bin/env bash
# Build the Cascada methodology document: cascada.md -> HTML + PDF.
# PDF: pandoc -> LaTeX -> xelatex (twice, for TOC). HTML: pandoc standalone,
# MathJax equations, citeproc references. Run from this directory.
set -euo pipefail
cd "$(dirname "$0")"

MD=cascada.md
BIB=refs.bib
CSL=chicago-author-date.csl
XELATEX=$(command -v xelatex || echo /usr/local/texlive/2026/bin/x86_64-linux/xelatex)

echo "==> $MD -> cascada.html"
pandoc "$MD" --bibliography="$BIB" --csl="$CSL" --citeproc \
  --mathjax --standalone --toc --toc-depth=2 \
  --metadata lang=en \
  -o cascada.html

echo "==> $MD -> cascada.pdf (xelatex)"
pandoc "$MD" --bibliography="$BIB" --csl="$CSL" --citeproc \
  --pdf-engine="$XELATEX" -V documentclass=article -V fontsize=11pt \
  -V geometry:margin=2.4cm -V colorlinks=true \
  -o cascada.pdf

echo "==> done"
grep -c "class=.*(ref-cite\|citation)" cascada.html >/dev/null 2>&1 || true
python3 - <<'EOF'
import re
h=open('cascada.html').read()
print("html citations:", len(re.findall(r'class="citation"', h)),
      "| html size:", len(h))
EOF
ls -la cascada.html cascada.pdf
