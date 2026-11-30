/**
 * Render content/story.md from content/story.json, without importing from
 * Notion. The import does this itself; this is for when story.json changed
 * some other way, e.g. after resolving a merge conflict in it.
 *
 *   npm run render:markdown
 */

import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Story } from '../src/model.ts';
import { renderStoryMarkdown } from './markdown.ts';

const content = join(import.meta.dirname, '..', 'content');

const story = JSON.parse(await readFile(join(content, 'story.json'), 'utf8')) as Story;
await writeFile(join(content, 'story.md'), renderStoryMarkdown(story));

console.log('Wrote content/story.md');
