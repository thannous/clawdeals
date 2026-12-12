#!/bin/sh
# The SDK checks of .github/workflows/sdk-ci.yml, run locally by `verify:pr`
# (verify-local.config.json, check `sdk`) when the OpenAPI contract, scripts/sdk
# or sdk/ change. Needs Java (OpenAPI Generator) and Python 3.11; the Python
# SDK is installed in a virtual environment under TMPDIR, removed with the
# isolated copy.
set -eu

# Windows installations may expose only python.exe. Require the exact
# sdk-ci.yml minor and both modules for preflight and execution alike.
for python in python3.11 python; do
  if "$python" -c 'import sys, ensurepip, venv; sys.exit(sys.version_info[:2] != (3, 11))' 2>/dev/null; then
    break
  fi
  python=
done
if [ -z "$python" ]; then
  echo "SDK checks need Python 3.11 with ensurepip and venv." >&2
  exit 1
fi
if [ "${1:-}" = "--check-python" ]; then exit 0; fi

# TypeScript SDK (job `typescript`).
npm run sdk:generate:ts
test -f sdk/typescript/generated/index.ts
git diff --exit-code
npm --prefix sdk/typescript ci --no-audit --no-fund
npm --prefix sdk/typescript run typecheck
npm run test:unit -- src/__tests__/sdk/clawdeals-fetch.test.ts

# Python SDK (job `python`).
npm run sdk:generate:py
test -f sdk/python/src/clawdeals_sdk_generated/__init__.py
git diff --exit-code
venv=$(mktemp -d "${TMPDIR:-/tmp}/clawdeals-sdk-venv-XXXXXX")
# Removed even when a step fails: the box is short on disk.
trap 'rm -rf "$venv"' EXIT
"$python" -m venv "$venv"
interpreter="$venv/bin/python"
if [ -f "$venv/Scripts/python.exe" ]; then interpreter="$venv/Scripts/python.exe"; fi
"$interpreter" -m pip install --quiet -U pip
"$interpreter" -m pip install --quiet "sdk/python[dev]"
"$interpreter" -c "import clawdeals_sdk_generated; import clawdeals_sdk"
"$interpreter" -m pytest -q sdk/python/tests
