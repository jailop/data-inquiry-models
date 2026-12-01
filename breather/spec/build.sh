#!/usr/bin/env bash
# Breather model documentation: breather.md + refs.bib -> breather.html + breather.pdf
# Pipeline (Data Inquiry standard): pandoc --citeproc -> standalone HTML (MathJax),
# pandoc --citeproc -> LaTeX -> xelatex -> PDF.
set -euo pipefail
cd "$(dirname "$0")"

CSL=chicago-author-date.csl

echo "[1/2] HTML (citeproc + MathJax)"
pandoc breather.md \
  --standalone \
  --citeproc --bibliography=refs.bib --csl="$CSL" \
  --mathjax --toc --toc-depth=2 \
  --metadata title="Breather — Household Debt Repayment and Liquidity Model" \
  -o breather.html

echo "[2/2] PDF (pandoc -> LaTeX -> xelatex)"
pandoc breather.md \
  --pdf-engine=xelatex \
  --citeproc --bibliography=refs.bib --csl="$CSL" \
  --toc --toc-depth=2 \
  -V documentclass=article \
  -V papersize=a4 \
  -V geometry:margin=2.4cm \
  -V fontsize=10pt \
  -V colorlinks=true \
  -V linkcolor=blue \
  -o breather.pdf

echo "done:"
ls -la breather.html breather.pdf
