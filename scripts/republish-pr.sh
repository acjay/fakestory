#!/usr/bin/env bash
# After a fresh import (see .github/workflows/republish.yml): save the story
# to the content repository ($CONTENT_REPO, checked out at content-repo/),
# and if it differs from what main publishes, pin it in content.lock.json on
# $BRANCH and open a pull request for that, or update the one that's open.
# The pull request changes only the pin; the story's changes are in the
# content repository, linked from its description. Pushes only when the pin
# differs from what $BRANCH already has, since every push starts a
# Cloudflare preview build.
#
# Until content/ leaves this repository, main may have no pin: then what
# main publishes is its content/, and the import is compared with that.
set -euo pipefail

summary() { echo "$1" >> "${GITHUB_STEP_SUMMARY:-/dev/stdout}"; }

# The time now, for the pull request's title and comment.
now="$(TZ="${TIMEZONE:-UTC}" date '+%Y-%m-%d %H:%M %Z')"

open_pr() { gh pr list --head "$BRANCH" --state open --json number --jq '.[0].number // empty'; }

bot() { git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' "$@"; }

# The files of the story, as content/ and the content repository hold them.
CONTENT_FILES=(story.json story.md images)

# 1. Save the import to the content repository, if it changed there.
for name in "${CONTENT_FILES[@]}"; do
  rm -rf "content-repo/$name"
  cp -R "content/$name" "content-repo/$name"
done
if [ -n "$(git -C content-repo status --porcelain)" ]; then
  git -C content-repo add -A
  bot -C content-repo commit --quiet -m "Import from Notion ($now)"
  git -C content-repo push --quiet origin HEAD
  summary "Saved the import to $CONTENT_REPO."
fi
commit="$(git -C content-repo rev-parse HEAD)"

# 2. Nothing to publish: main already publishes this story.
main_pin="$( (git show HEAD:content.lock.json 2>/dev/null || true) | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(s).commit)}catch{}})')"
if [ -n "$main_pin" ]; then
  if [ "$main_pin" = "$commit" ] || [ -z "$(git -C content-repo diff --name-only "$main_pin" "$commit")" ]; then
    summary 'No changes: the story in Notion matches what is published.'
    exit 0
  fi
  changes="$(git -C content-repo diff --stat "$main_pin" "$commit" | tail -1)"
  compare="$GITHUB_SERVER_URL/$CONTENT_REPO/compare/$main_pin...$commit"
else
  if [ -z "$(git status --porcelain -- content)" ]; then
    summary 'No changes: the story in Notion matches what is published.'
    exit 0
  fi
  changes="$(git diff --stat -- content | tail -1)"
  compare="$GITHUB_SERVER_URL/$CONTENT_REPO/commit/$commit"
fi

# Links to one file's changes on that page. GitHub names each file's place
# in a diff after the SHA-256 of its path, and `short_path` (the first 7
# characters of it) shows a Markdown file's changes rendered instead.
file_hash() { printf '%s' "$1" | sha256sum | cut -c1-64; }
diff_link() { echo "$compare#diff-$(file_hash "$1")"; }
rendered_link() { echo "$compare?short_path=$(file_hash "$1" | cut -c1-7)#diff-$(file_hash "$1")"; }

# 3. Pin it on top of main. Only the pin changes: content/ goes back to main's.
git checkout --quiet -- content 2>/dev/null || true
git clean --quiet -fd -- content
git switch --quiet -C "$BRANCH"
printf '{ "repository": "%s", "commit": "%s" }\n' "$CONTENT_REPO" "$commit" > content.lock.json
git add content.lock.json
bot commit --quiet -m "Update content from Notion ($(date -u +%Y-%m-%d))"

# 4. Already up for review: the branch pins exactly this. Nothing to push,
# but main may have changed since (e.g. a demo's pull request merged), so
# check the demo addresses again, against the commit the pull request has.
if git fetch --quiet origin "$BRANCH" 2>/dev/null &&
  [ "$(git show HEAD:content.lock.json)" = "$(git show FETCH_HEAD:content.lock.json 2>/dev/null)" ]; then
  existing_pr="$(open_pr)"
  if [ -n "$existing_pr" ]; then
    summary "No new changes in Notion; checked pull request #$existing_pr's demo addresses against main again."
    COMMENT="Checked again at $now, against main as it stands. The story in Notion hasn't changed since the last update." \
      node scripts/demoUrlStatus.ts "$existing_pr" "$(git rev-parse FETCH_HEAD)"
    exit 0
  fi
  # No pull request open for it (one was closed): open one below.
fi

# 5. Push it, replacing the branch's previous pin. The branch only ever
# holds main plus one commit.
git push --quiet --force origin "$BRANCH"

body="$(
  cat <<BODY
**Preview:** $PREVIEW_URL

The story in Notion has changes that aren't published yet. Merging this pull request publishes them.

Changes: $changes ([all of them, in the content repository]($compare))

- \`story.md\`, the story's text: [diff]($(diff_link story.md)) · [rendered]($(rendered_link story.md))
- \`story.json\`, what the site reads: [diff]($(diff_link story.json))

Opened by the [Create PR to update content]($GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/workflows/republish.yml) workflow, which updates this pull request when Notion changes again. See the [run's summary]($GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID) for the import's report.
BODY
)"

# 6. Open a pull request, or update the open one.
# Its title says when its pin was last updated.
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

# 7. Demo addresses (checked by the import, in demo-urls.json): labels, one
# comment, edited on each run, listing them with links to Notion, and the "Demo addresses" status,
# which fails, and fails this run, while the story uses a demo main doesn't
# have. See scripts/demoUrlStatus.ts.
COMMENT="$comment" node scripts/demoUrlStatus.ts "$open_pr" "$(git rev-parse HEAD)"
