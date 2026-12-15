#!/bin/bash
# Auto-commit and push the skinorder repo after Claude edits a file in it.
# Called by a Claude Code PostToolUse hook (Edit/Write); reads the hook JSON on stdin.
REPO="$(cd "$(dirname "$0")/.." && pwd)"
f=$(jq -r '.tool_input.file_path // .tool_response.filePath // empty')
case "$f" in "$REPO"/*) ;; *) exit 0 ;; esac

cd "$REPO" || exit 0
LOCK="$REPO/.git/autopush.lock"
mkdir "$LOCK" 2>/dev/null || exit 0   # another push is running; it will pick this change up
(
  trap 'rmdir "$LOCK"' EXIT
  # Loop so edits made while a push is running are not left behind.
  while :; do
    sleep 3   # let quick consecutive edits land in one commit
    git add -A
    git diff --cached --quiet && exit 0
    files=$(git diff --cached --name-only | head -3 | xargs -n1 basename | paste -sd, -)
    git commit -qm "Update ${files}" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" || exit 1
    git push -q origin main || exit 1
  done
) >>"$REPO/.git/autopush.log" 2>&1 &
exit 0
