#!/usr/bin/env bash
# Master verification runner for the Cascada model. Zero external deps beyond
# node (>=18) and python3+numpy. Any failure -> non-zero exit.
# Usage: ./check.sh [--with-docs]
set -uo pipefail
cd "$(dirname "$0")"
fail=0
step () { printf "\n\033[1m== %s ==\033[0m\n" "$1"; }
run () { if "$@"; then :; else echo "  ^ FAILED: $*"; fail=1; fi; }

step "node:test suite (§6.2)"
run node --test

step "claim harness — every number in the docs"
run node verification/run-claims.js

step "edge-case harness (review §4.4)"
run node verification/edge-cases.js

step "no-DOM CI gate (spec §4.3)"
run node tools/ci-no-dom.js

step "contract validator smoke"
run bash -c "echo '{\"anios\":55,\"freq\":\"daily\"}' | node engine/validate.js --stdin >/dev/null"

step "Python/NumPy out-of-band cross-check (spec §6.4)"
run python3 validation/crosscheck.py

if [ "${1:-}" = "--with-docs" ]; then
  step "documentation build (html + pdf + single page)"
  ( cd spec && run ./build.sh && run ./build-page.sh )
fi

printf "\n\033[1m%s\033[0m\n" "$([ $fail = 0 ] && echo 'ALL CHECKS GREEN' || echo 'SOME CHECKS FAILED')"
exit $fail
