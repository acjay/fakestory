#!/usr/bin/env bash
# The daily health check of the live site (.github/workflows/health-check.yml),
# which can also be run by hand: `bash scripts/health-check.sh`.
#
# It checks that production answers with the real story rather than the
# invented fixture, that a demo page loads, that www and http:// redirect,
# that HTTPS is enforced, and that the certificate is not about to expire.
# With GH_TOKEN and GITHUB_REPOSITORY set, it also checks that Cloudflare's
# latest build of main succeeded.
#
# Each failure prints one line saying what is wrong; the script exits with an
# error if there was any, so the workflow run fails and GitHub emails about
# it. It prints only addresses and status codes, never story text.

set -uo pipefail

SITE='https://fakestory.music'

# The real story's sitemap lists about 56 pages; the fixture's lists a handful.
MIN_SITEMAP_PAGES=40

# Warn this many days before the certificate expires. Cloudflare renews it on
# its own well before then, so getting this close means renewal is stuck.
MIN_CERTIFICATE_DAYS=14

failures=0

fail() {
  echo "FAIL: $1"
  failures=$((failures + 1))
}

pass() {
  echo "ok: $1"
}

# The status code of an address, without following redirects.
status_of() {
  curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$1"
}

# The page that is the start of a section, and a demo: both must load.
for path in / /3-s-a-crowd/ /demos/keyboard/ /sitemap.xml; do
  code="$(status_of "$SITE$path")"
  if [ "$code" = 200 ]; then
    pass "$path answers 200"
  else
    fail "$path answers $code, not 200"
  fi
done

# The real story, not the fixture: its sitemap has many pages.
pages="$(curl -s --max-time 20 "$SITE/sitemap.xml" | grep -o '<loc>' | wc -l)"
if [ "$pages" -ge "$MIN_SITEMAP_PAGES" ]; then
  pass "the sitemap lists $pages pages"
else
  fail "the sitemap lists $pages pages, fewer than $MIN_SITEMAP_PAGES: is the build using the fixture?"
fi

# Redirects to the one address the site lives at.
for from in 'https://www.fakestory.music/' 'http://fakestory.music/'; do
  location="$(curl -s -o /dev/null -w '%{redirect_url}' --max-time 20 "$from")"
  if [ "$location" = "$SITE/" ]; then
    pass "$from redirects to $SITE/"
  else
    fail "$from redirects to '${location}', not $SITE/"
  fi
done

# HTTPS is enforced in browsers that have visited.
if curl -sI --max-time 20 "$SITE/" | grep -qi '^strict-transport-security:'; then
  pass 'HSTS header is sent'
else
  fail 'no Strict-Transport-Security header: check SSL/TLS → Edge Certificates in Cloudflare'
fi

# The certificate's remaining life.
expiry="$(echo | openssl s_client -servername fakestory.music -connect fakestory.music:443 2>/dev/null |
  openssl x509 -noout -enddate 2>/dev/null | sed 's/^notAfter=//')"
if [ -z "$expiry" ]; then
  fail 'could not read the certificate'
else
  days_left=$((($(date -d "$expiry" +%s) - $(date +%s)) / 86400))
  if [ "$days_left" -ge "$MIN_CERTIFICATE_DAYS" ]; then
    pass "the certificate has $days_left days left"
  else
    fail "the certificate expires in $days_left days"
  fi
fi

# Cloudflare's latest build of main (GitHub's checks API:
# https://docs.github.com/en/rest/checks/runs#list-check-runs-for-a-git-reference).
if [ -n "${GH_TOKEN:-}" ] && [ -n "${GITHUB_REPOSITORY:-}" ]; then
  conclusion="$(gh api "repos/$GITHUB_REPOSITORY/commits/main/check-runs" \
    --jq '[.check_runs[] | select(.app.slug == "cloudflare-workers-and-pages")][0].conclusion // "none"')"
  case "$conclusion" in
    success) pass "Cloudflare's latest build of main succeeded" ;;
    null | none) pass "Cloudflare's latest build of main has not finished, or has no check" ;;
    *) fail "Cloudflare's latest build of main ended '$conclusion': open the check on main's latest commit for its log" ;;
  esac
fi

if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed."
  exit 1
fi

echo 'All checks passed.'
