#!/usr/bin/env bash
# Stop hook: агент жұмысын аяқтамас бұрын `npm run check:fast` (lint + vitest + build).
# Сәтсіз болса, exit 2: агент тоқтамай, қатені түзетеді. Қайталанған Stop-та (stop_hook_active) өткізіп жібереміз.
input=$(cat)
if printf '%s' "$input" | grep -q '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then
  exit 0
fi
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0
# Код өзгермесе (тек құжат т.б.), тексерудің қажеті жоқ
if git diff --quiet HEAD -- src tests scripts package.json vite.config.js vitest.config.js 2>/dev/null \
  && [ -z "$(git ls-files --others --exclude-standard -- src tests scripts)" ]; then
  exit 0
fi
log=$(npm run -s check:fast 2>&1)
status=$?
if [ $status -ne 0 ]; then
  echo "npm run check:fast сәтсіз аяқталды. Қатені түзетіңіз:" >&2
  printf '%s\n' "$log" | grep -iE "error|✗|fail|×" | head -20 >&2
  echo "--- соңы:" >&2
  printf '%s\n' "$log" | tail -15 >&2
  exit 2
fi
exit 0
