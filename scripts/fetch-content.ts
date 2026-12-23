/**
 * Puts the pinned commit of the story's content (see scripts/contentPin.ts)
 * in `content/`, before a build or to work locally (`npm run content:pull`).
 *
 * It reads the content repository with a GitHub token: `CONTENT_TOKEN` if
 * set (Cloudflare's builds), or else your GitHub CLI login (`gh auth token`).
 * The token only needs read access to that repository's contents.
 */

import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  COMMIT_FILE,
  CONTENT_DIR,
  CONTENT_FILES,
  fetchedCommit,
  mustFetch,
  readPin,
  tarballUrl,
  type ContentPin,
} from './contentPin.ts';

const pin = readPin();

if (!pin) {
  console.log('No content.lock.json: building with content/ as it is.');
} else if (fetchedCommit() === pin.commit) {
  console.log(`content/ already holds ${pin.repository}@${pin.commit.slice(0, 7)}.`);
} else {
  try {
    await fetchContent(pin, token());
    console.log(`Fetched ${pin.repository}@${pin.commit.slice(0, 7)} into content/.`);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    if (mustFetch()) {
      console.error(`Couldn't fetch the story's content (${pin.repository}@${pin.commit.slice(0, 7)}): ${reason}`);
      console.error('Check that the build has a CONTENT_TOKEN that can read that repository. See docs/hosting.md.');
      // Names only, never values: shows which of the host's variables and secrets reached the build.
      console.error(`The build's environment variables: ${Object.keys(process.env).sort().join(', ')}`);
      process.exit(1);
    }
    console.warn(`Couldn't fetch the story's content: ${reason}`);
    console.warn('Carrying on with content/ as it is (or the invented fixture, if there is none).');
  }
}

/** A token that can read the content repository: CONTENT_TOKEN, or the GitHub CLI's login. */
function token(): string {
  if (process.env.CONTENT_TOKEN) {
    return process.env.CONTENT_TOKEN;
  }

  try {
    return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    throw new Error('no CONTENT_TOKEN, and no GitHub CLI login to fall back on');
  }
}

/** Download the pinned commit and replace content/'s files with its. */
async function fetchContent(pin: ContentPin, githubToken: string): Promise<void> {
  const response = await fetch(tarballUrl(pin), {
    headers: { Authorization: `Bearer ${githubToken}`, Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status} ${response.statusText}`);
  }

  const work = mkdtempSync(join(tmpdir(), 'fakestory-content-'));
  try {
    // GitHub's tarballs hold one top-level folder, named after the repository and commit.
    const tarball = join(work, 'content.tar.gz');
    writeFileSync(tarball, Buffer.from(await response.arrayBuffer()));
    const unpacked = join(work, 'unpacked');
    mkdirSync(unpacked);
    execFileSync('tar', ['-xzf', tarball, '-C', unpacked, '--strip-components=1']);

    // Only the site's files, replacing what was there.
    mkdirSync(CONTENT_DIR, { recursive: true });
    for (const name of CONTENT_FILES) {
      rmSync(join(CONTENT_DIR, name), { recursive: true, force: true });
      cpSync(join(unpacked, name), join(CONTENT_DIR, name), { recursive: true });
    }
    writeFileSync(COMMIT_FILE, `${pin.commit}\n`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
