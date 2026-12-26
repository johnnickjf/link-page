#!/usr/bin/env bash
# Roda a suíte E2E inteira em partes simultâneas (Linux): um build só, e cada parte com
# backend, banco e portas próprios, isolados por um espaço de rede.
#
#   npm run test:e2e:fast                      # tudo
#   npm run test:e2e:fast -- --update-snapshots
#   E2E_PARTS=2 npm run test:e2e:fast          # computador com pouca memória
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE/.."
PARTS="${E2E_PARTS:-3}"
OUT="$HERE/.tmp/parts"
rm -rf "$OUT" && mkdir -p "$OUT"

if [ "${E2E_SKIP_BUILD:-0}" != "1" ] || [ ! -f .output/server/index.mjs ]; then
  E2E_BUILD_ONLY=1 bash e2e/start-frontend.sh || exit 1
fi

pids=()
for project in mobile desktop; do
  for i in $(seq 1 "$PARTS"); do
    name="$project-$i"
    # O servidor de cada parte sai junto com ela (--kill-child).
    E2E_SKIP_BUILD=1 E2E_TMP="$OUT/$name" unshare -rn --pid --fork --kill-child bash -c \
      'ip link set lo up && exec npx playwright test "$@"' _ \
      --project="$project" --shard="$i/$PARTS" --reporter=list --output="$OUT/$name/results" "$@" \
      >"$OUT/$name.log" 2>&1 &
    pids+=("$!:$name")
  done
done

failed=0
for entry in "${pids[@]}"; do
  wait "${entry%%:*}" || failed=1
  echo "== ${entry#*:}"
  grep -aE '^ +[0-9]+ (passed|failed|flaky|skipped|did not run)|^Error|^ +\[(mobile|desktop)\]' "$OUT/${entry#*:}.log" | sort -u
done
echo "Registros completos em $OUT"
exit "$failed"
