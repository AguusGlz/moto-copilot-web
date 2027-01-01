#!/usr/bin/env bash
# Checks that the versioned files can be published.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

failed=0

report() {
  echo "ERROR: $1" >&2
  echo "$2" >&2
  failed=1
}

# Only the file name is shown, so the key is not copied into the CI log.
keys=$(git grep -lIE 'sk-ant-[A-Za-z0-9]|gh[pousr]_[A-Za-z0-9]{20}|github_pat_[A-Za-z0-9]|-----BEGIN [A-Z ]*PRIVATE KEY' || true)
[ -z "$keys" ] || report "something shaped like a key was found in" "$keys"

emails=$(git grep -nIoE '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}' \
  | grep -vE '@(example\.(com|org)|users\.noreply\.github\.com)$' || true)
[ -z "$emails" ] || report "found emails that are not examples" "$emails"

# Every dependency must come from the public npm registry.
if [ -f package-lock.json ]; then
  hosts=$(grep -oE '"resolved": "[a-z+]+://[^/"]+' package-lock.json | sort -u \
    | grep -vxE '"resolved": "https://registry\.npmjs\.org' || true)
  [ -z "$hosts" ] || report "package-lock.json uses registries that are not public" "$hosts"
fi

[ "$failed" -eq 0 ] && echo "OK: no keys, real emails or internal registries."
exit "$failed"
