# Breather model — build targets.
#
#   make build   -> dist/breather.html  (SINGLE self-contained page: engine
#                   bundled + inlined; styles and design-token fallback are
#                   already in the page. Copy it to the website yourself.)
#   make docs    -> spec/breather.html + spec/breather.pdf (methodology doc)
#   make test    -> engine test suite + headless UI verification of the page
#   make all     -> build + test + docs
#   make clean   -> remove generated files
#
# Dev variant: interface/breather.html (external script tag) for editing.

NPM     ?= npm
PYTHON  ?= python3

.PHONY: all build docs test clean

all: build test docs

build: dist/breather.html

interface/engine.bundle.js: engine/engine.ts engine/types.ts engine/index.ts
	$(NPM) exec -- esbuild engine/index.ts --bundle --format=iife \
	  --global-name=BreatherEngine --target=es2022 --minify \
	  --outfile=interface/engine.bundle.js

dist/breather.html: interface/breather.html interface/engine.bundle.js scripts/inline.py
	@mkdir -p dist
	$(PYTHON) scripts/inline.py interface/breather.html interface/engine.bundle.js dist/breather.html

docs:
	bash spec/build.sh

test: interface/engine.bundle.js
	$(NPM) exec -- node --test tests/engine.test.ts
	$(NPM) exec -- node tests/uitest.mjs dist/breather.html

clean:
	rm -rf dist interface/engine.bundle.js spec/breather.html spec/breather.pdf
