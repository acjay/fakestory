#!/usr/bin/env bash
# After a fresh import (see .github/workflows/republish.yml): if the story
# differs from main, put it on $BRANCH and open a pull request for it, or
# update the one that's open. Pushes only when the snapshot differs from
# what $BRANCH already has, since every push starts a Cloudflare preview
# build.
set -euo pipefail

summary() { echo "$1" >> "${GITHUB_STEP_SUMMARY:-/dev/stdout}"; }

# The time now, for the pull request's title and comment.
now="$(TZ="${TIMEZONE:-UTC}" date '+%Y-%m-%d %H:%M %Z')"

open_pr() { gh pr list --head "$BRANCH" --state open --json number --jq '.[0].number // empty'; }

# 1. Nothing to publish: Notion matches main.
if [ -z "$(git status --porcelain -- content)" ]; then
  summary 'No changes: the story in Notion matches what is published.'
  exit 0
fi

# 2. Commit the new snapshot on top of main.
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git switch --quiet -C "$BRANCH"
git add content
git commit --quiet -m "Update content from Notion ($(date -u +%Y-%m-%d))"

# 3. Already up for review: the branch has exactly this snapshot. Nothing to
# push, but main may have changed since (e.g. a demo's pull request merged),
# so check the demo addresses again, against the commit the pull request has.
if git fetch --quiet origin "$BRANCH" 2>/dev/null &&
  [ "$(git rev-parse HEAD:content)" = "$(git rev-parse FETCH_HEAD:content)" ]; then
  existing_pr="$(open_pr)"
  if [ -n "$existing_pr" ]; then
    summary "No new changes in Notion; checked pull request #$existing_pr's demo addresses against main again."
    COMMENT="Checked again at $now, against main as it stands. The story in Notion hasn't changed since the last update." \
      node scripts/demoUrlStatus.ts "$existing_pr" "$(git rev-parse FETCH_HEAD)"
    exit 0
  fi
  # No pull request open for it (one was closed): open one below.
fi

# 4. Push it, replacing the branch's previous snapshot. The branch only ever
# holds main plus one import commit.
git push --quiet --force origin "$BRANCH"

changes="$(git diff --stat origin/main -- content | tail -1)"
body="$(
  cat <<BODY
**Preview:** $PREVIEW_URL

The story in Notion has changes that aren't published yet. Merging this pull request publishes them.

Changes: $changes

Opened by the [Create PR to update content]($GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/workflows/republish.yml) workflow, which updates this pull request when Notion changes again. See the [run's summary]($GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID) for the import's report.
BODY
)"

# 5. Open a pull request, or update the open one.
# Its title says when its snapshot was last updated.
title="Update content from Notion ($now)"
open_pr="$(open_pr)"
if [ -z "$open_pr" ]; then
  gh pr create --base main --head "$BRANCH" --title "$title" --body "$body"
  open_pr="$(open_pr)"
  comment="Opened with the story in Notion as of $now."
  summary "Opened a pull request for the changes in Notion."
else
  gh pr edit "$open_pr" --title "$title" --body "$body"
  comment="Updated with the story in Notion as of $now."
  summary "Updated pull request #$open_pr with the latest changes in Notion."
fi

# 6. Demo addresses (checked by the import, in demo-urls.json): labels, one
# comment, edited on each run, listing them with links to Notion, and the "Demo addresses" status,
# which fails, and fails this run, while the story uses a demo main doesn't
# have. See scripts/demoUrlStatus.ts.
COMMENT="$comment" node scripts/demoUrlStatus.ts "$open_pr" "$(git rev-parse HEAD)"
