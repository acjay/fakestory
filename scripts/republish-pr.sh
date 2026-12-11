#!/usr/bin/env bash
# After a fresh import (see .github/workflows/republish.yml): if the story
# differs from main, put it on $BRANCH and open a pull request for it, or
# update the one that's open. Pushes only when the snapshot differs from
# what $BRANCH already has, since every push starts a Cloudflare preview
# build.
set -euo pipefail

summary() { echo "$1" >> "${GITHUB_STEP_SUMMARY:-/dev/stdout}"; }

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

# 3. Already up for review: the branch has exactly this snapshot.
if git fetch --quiet origin "$BRANCH" 2>/dev/null &&
  [ "$(git rev-parse HEAD:content)" = "$(git rev-parse FETCH_HEAD:content)" ]; then
  summary "No new changes since the last import; the pull request for $BRANCH is up to date."
  exit 0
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
open_pr="$(gh pr list --head "$BRANCH" --state open --json number --jq '.[0].number // empty')"
if [ -z "$open_pr" ]; then
  gh pr create --base main --head "$BRANCH" --title 'Update content from Notion' --body "$body"
  open_pr="$(gh pr list --head "$BRANCH" --state open --json number --jq '.[0].number')"
  comment="Opened with the story in Notion as of $(date -u '+%Y-%m-%d %H:%M UTC')."
  summary "Opened a pull request for the changes in Notion."
else
  gh pr edit "$open_pr" --body "$body"
  comment="Updated with the story in Notion as of $(date -u '+%Y-%m-%d %H:%M UTC')."
  summary "Updated pull request #$open_pr with the latest changes in Notion."
fi

# 6. Demo addresses that aren't at fakestory.music (listed by the import, in
# demo-urls.md): label the pull request, and list them, each linked to its
# block in Notion, so they can be fixed there. See scripts/demoUrls.ts.
label='stale demo URLs'
if [ -s demo-urls.md ]; then
  gh label create "$label" --color d93f0b \
    --description 'The story in Notion has demo addresses that aren’t at fakestory.music' 2>/dev/null || true
  gh pr edit "$open_pr" --add-label "$label"
  comment="$comment

**Demo addresses to update in Notion.** These aren't at fakestory.music. Those whose pull request has merged are published at fakestory.music already; the others are published as they are.

$(cat demo-urls.md)"
  summary "Labeled pull request #$open_pr \"$label\"."
else
  gh pr edit "$open_pr" --remove-label "$label" 2>/dev/null || true
fi

gh pr comment "$open_pr" --body "$comment"
