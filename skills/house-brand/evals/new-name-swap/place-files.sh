#!/usr/bin/env bash
# Give the run its own writable copy of the skill, so a rename can actually be saved.
set -eu
SKILL="$(cd "$(dirname "$0")/../.." && pwd)"
mkdir -p house-brand
cp -R "$SKILL/." house-brand/
rm -rf house-brand/evals house-brand/eval-results*.json
