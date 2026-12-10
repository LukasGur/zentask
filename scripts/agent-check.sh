#!/bin/sh
# Feedback loop for AI coding agents (wired as a PostToolUse hook in
# .claude/settings.json). It runs right after the agent edits a file and
# checks only that file, so the agent sees a mistake within a second instead
# of at the end of the task.
#
# Input: the hook JSON on stdin. Exit code 2 sends stderr back to the agent.

file=$(node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>{try{console.log(JSON.parse(s).tool_input.file_path||"")}catch{console.log("")}})')
root=$(cd "$(dirname "$0")/.." && pwd)

case "$file" in
  "$root"/backend/*) exit 0 ;; # PHP is checked in Docker: make backend-check
  "$root"/prototype/*|"$root"/build/*|*/node_modules/*) exit 0 ;;
esac

cd "$root" || exit 0

case "$file" in
  "$root"/openapi/openapi.yaml)
    # The contract changed: regenerate the frontend types, then let tsc find what broke.
    npm run --silent api:types >/dev/null 2>&1
    output=$(npx tsc --project tsconfig.json --noEmit 2>&1) || {
      echo "openapi.yaml changed, src/api/schema.d.ts was regenerated and the frontend no longer type-checks:" >&2
      echo "$output" | head -30 >&2
      exit 2
    }
    ;;
  *.ts|*.tsx)
    output=$(npx eslint -c ./.eslintrc.json "$file" 2>&1) || { echo "$output" >&2; exit 2; }
    npx prettier --check "$file" >/dev/null 2>&1 || {
      echo "Prettier: $file is not formatted. Run: npx prettier --write \"$file\"" >&2
      exit 2
    }
    ;;
  *.css|*.json|*.md|*.yaml|*.yml)
    npx prettier --check "$file" >/dev/null 2>&1 || {
      echo "Prettier: $file is not formatted. Run: npx prettier --write \"$file\"" >&2
      exit 2
    }
    ;;
esac

exit 0
