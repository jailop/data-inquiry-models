#!/usr/bin/env bash
# Credit model documentation: credit.md + refs.bib -> credit.html + credit.pdf
# Pipeline (Data Inquiry standard): pandoc --citeproc -> standalone HTML (MathJax),
# pandoc --citeproc -> LaTeX -> xelatex -> PDF.
set -euo pipefail
cd "$(dirname "$0")"

CSL=chicago-author-date.csl

echo "[1/2] HTML (citeproc + MathJax)"
pandoc credit.md \
  --standalone \
  --citeproc --bibliography=refs.bib --csl="$CSL" \
  --mathjax --toc --toc-depth=2 \
  --metadata title="Credit — Household Debt Repayment and Liquidity Model" \
  -o credit.html

echo "[2/2] PDF (pandoc -> LaTeX -> xelatex)"
pandoc credit.md \
  --pdf-engine=xelatex \
  --citeproc --bibliography=refs.bib --csl="$CSL" \
  --toc --toc-depth=2 \
  -V documentclass=article \
  -V papersize=a4 \
  -V geometry:margin=2.4cm \
  -V fontsize=10pt \
  -V colorlinks=true \
  -V linkcolor=blue \
  -o credit.pdf

echo "done:"
ls -la credit.html credit.pdf
