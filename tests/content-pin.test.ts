import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { fetchedCommit, mustFetch, readPin, tarballUrl } from '../scripts/contentPin.ts';

const COMMIT = '64a40dfd26a560b3a5727fff1409333a5579156d';

/** A file with this text, in a folder of its own. */
function fileWith(text: string): string {
  const file = join(mkdtempSync(join(tmpdir(), 'content-pin-')), 'file');
  writeFileSync(file, text);
  return file;
}

describe('the content pin', () => {
  it('is read from content.lock.json', () => {
    const pin = readPin(fileWith(JSON.stringify({ repository: 'acjay/fakestory-content', commit: COMMIT })));
    expect(pin).toEqual({ repository: 'acjay/fakestory-content', commit: COMMIT });
    expect(tarballUrl(pin!)).toBe(`https://api.github.com/repos/acjay/fakestory-content/tarball/${COMMIT}`);
  });

  it('is optional', () => {
    expect(readPin('/nowhere/content.lock.json')).toBeNull();
    expect(fetchedCommit('/nowhere/.commit')).toBeNull();
  });

  it('must name a repository and a full commit', () => {
    expect(() => readPin(fileWith(JSON.stringify({ repository: 'fakestory-content', commit: COMMIT })))).toThrow(
      'owner/name',
    );
    expect(() =>
      readPin(fileWith(JSON.stringify({ repository: 'acjay/fakestory-content', commit: '64a40df' }))),
    ).toThrow('40-character');
  });

  it('remembers what content/ was fetched from', () => {
    expect(fetchedCommit(fileWith(`${COMMIT}\n`))).toBe(COMMIT);
  });
});

describe('mustFetch', () => {
  it('is true for Cloudflare’s builds, production and previews', () => {
    expect(mustFetch({ WORKERS_CI: '1' })).toBe(true);
    expect(mustFetch({ WORKERS_CI_BRANCH: 'main' })).toBe(true);
    expect(mustFetch({ WORKERS_CI_BRANCH: 'some-branch' })).toBe(true);
  });

  it('is false elsewhere', () => {
    expect(mustFetch({})).toBe(false);
  });
});
