#!/usr/bin/env python3
"""Inline the bundled engine into the interface page -> single self-contained HTML.
Usage: scripts/inline.py <page.html> <bundle.js> <out.html>"""
import sys
page, bundle, out = sys.argv[1:4]
h = open(page).read()
b = open(bundle).read()
assert "</script>" not in b, "bundle contains </script>"
tag = '<script src="engine.bundle.js"></script>'
assert tag in h, "bundle script tag missing from page"
open(out, "w").write(h.replace(tag, "<script>" + b + "</script>"))
print(f"built {out} ({len(h.replace(tag, b))} bytes)")
