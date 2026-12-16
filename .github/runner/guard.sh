#!/usr/bin/env bash
# Runs on the PC before every job (ACTIONS_RUNNER_HOOK_JOB_STARTED).
# The repository is public: anyone can open a pull request whose workflow asks
# for this runner. A non-zero exit stops the job before any of its code runs.
# It lives outside the repository checkout and belongs to root.
set -euo pipefail

allowed_repository="matiasromero/perdura"

head_repository() {
  python3 -I -c '
import json, sys
event = json.load(open(sys.argv[1]))
print(((event.get("pull_request") or {}).get("head") or {}).get("repo", {}).get("full_name", ""))
' "$GITHUB_EVENT_PATH"
}

reject() {
  echo "::error::This runner rejected the job: $1"
  exit 1
}

[ "${GITHUB_REPOSITORY:-}" = "$allowed_repository" ] || reject "unexpected repository"

case "${GITHUB_EVENT_NAME:-}" in
  push | workflow_dispatch) ;;
  pull_request)
    [ "$(head_repository)" = "$allowed_repository" ] || reject "the pull request comes from a fork"
    ;;
  *) reject "event not allowed" ;;
esac
