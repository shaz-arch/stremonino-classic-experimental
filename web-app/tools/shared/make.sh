#!/usr/bin/env bash
# Asks the shared core for its answers: make.sh <the core's folder> <where the fixtures go>
# KOTLINC: how to run the Kotlin compiler (default: kotlinc). JSON: org.json's classes or jar. KSTD: Kotlin's library jar.
set -euo pipefail
CORE="$1"; OUT="$(cd "$2" && pwd)"; HERE="$(cd "$(dirname "$0")" && pwd)"; W="$(mktemp -d)"
${KOTLINC:-kotlinc} -nowarn -cp "$JSON:$KSTD" -d "$W" "$CORE/src/main/kotlin" "$HERE/Shared.kt"
java -cp "$W:$CORE/src/main/resources:$JSON:$KSTD" SharedKt "$OUT"
