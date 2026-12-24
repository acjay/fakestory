/**
 * The story's content lives in a private repository (acjay/fakestory-content),
 * outside this one, so everything here is code under this repository's
 * license. `content.lock.json` pins the commit of it that builds use, and
 * `scripts/fetch-content.ts` puts that commit's files in `content/` before a
 * build. Without a pin, builds use `content/` as it is, or the invented
 * fixture (src/fixture.ts) when there's none.
 */

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export const ROOT = join(import.meta.dirname, '..')
export const LOCK_FILE = join(ROOT, 'content.lock.json')
export const CONTENT_DIR = join(ROOT, 'content')

/** Written into `content/` with the files: the commit they came from, to skip fetching it again. */
export const COMMIT_FILE = join(CONTENT_DIR, '.commit')

/** The files of the content repository that the site uses; anything else there (its README) stays out. */
export const CONTENT_FILES = ['story.json', 'story.md', 'images']

/** What `content.lock.json` says. */
export type ContentPin = {
  /** The content repository, as owner/name. */
  repository: string

  /** The full commit hash to build with. */
  commit: string
}

/** The pin, or null if there's none. Throws if it's there but malformed. */
export function readPin(file = LOCK_FILE): ContentPin | null {
  if (!existsSync(file)) {
    return null
  }

  const pin = JSON.parse(readFileSync(file, 'utf8')) as Partial<ContentPin>
  if (typeof pin.repository !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(pin.repository)) {
    throw new Error(`${file}: "repository" should be owner/name, e.g. "acjay/fakestory-content".`)
  }
  if (typeof pin.commit !== 'string' || !/^[0-9a-f]{40}$/.test(pin.commit)) {
    throw new Error(`${file}: "commit" should be a full 40-character commit hash.`)
  }
  return { repository: pin.repository, commit: pin.commit }
}

/**
 * The commit `content/` holds, as recorded when it was fetched, or null.
 *
 * It is null as well when any of the content's files (`CONTENT_FILES`) is
 * missing beside the record, for example after `story.json` was moved or
 * deleted, so that the next fetch downloads the content again instead of
 * leaving the build to fall back on the invented fixture.
 */
export function fetchedCommit(file = COMMIT_FILE): string | null {
  if (!existsSync(file)) {
    return null
  }

  const folder = dirname(file)
  const isComplete = CONTENT_FILES.every((name) => existsSync(join(folder, name)))

  return isComplete ? readFileSync(file, 'utf8').trim() : null
}

/**
 * Whether a build must have the pinned content, so failing to fetch it fails
 * the build: Cloudflare's builds, production and previews, which must never
 * publish the fixture or stale content. Builds elsewhere carry on with what's
 * there, with a warning.
 */
export function mustFetch(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.WORKERS_CI || env.WORKERS_CI_BRANCH)
}

/** Where to download a commit of a repository, as a gzipped tarball. */
export function tarballUrl(pin: ContentPin): string {
  return `https://api.github.com/repos/${pin.repository}/tarball/${pin.commit}`
}
