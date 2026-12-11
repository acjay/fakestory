# Publishing the story

> 🤖 **Agent-written.** This document was written by an AI agent.

The story is written in Notion. The site shows the version committed to this repository, in `content/story.json`, so a content change works like a code change: import, preview in a pull request, merge to publish.

## Updating content from GitHub

The quickest way: in the repository's **Actions** tab, pick **Create PR to update content** and press **Run workflow**. It imports the story and, if anything changed, opens a pull request from the `content/notion` branch, with its preview URL at the top. Review the preview and merge to publish.

- **It also runs nightly,** so changes in Notion that haven't been published show up as a pull request on their own.
- **One pull request at a time.** Later runs update the open pull request instead of opening another, and leave it alone if Notion hasn't changed since. The branch is replaced on each update, so don't push your own commits to `content/notion`; use a branch of your own for those.
- **Nothing changed, nothing happens.** If Notion matches what's published, the run just says so in its summary.
- **Problems stop it.** If the import finds problems, such as a footnote it can't place, the run fails and its summary lists them. Fix them in Notion and run it again.
- **Setup:** the workflow needs a Notion token as the `NOTION_TOKEN` Actions secret (Settings → Secrets and variables → Actions), and **Allow GitHub Actions to create and approve pull requests** turned on (Settings → Actions → General). Pull requests it opens don't start other workflows, such as the `content + code` check, but Cloudflare still builds their previews.

## Steps by hand

1. **Start a branch** from an up-to-date `main`:

   ```sh
   git switch main && git pull && git switch -c content/2026-11-25
   ```

2. **Import** the story from Notion (setup is in the README):

   ```sh
   npm run import:notion
   ```

   This writes `content/story.json`, a Markdown copy of it in `content/story.md`, and the images in `content/images/`. If anything would make it incomplete, such as a footnote that can't be placed, it saves nothing and lists the problems instead. Fix them in Notion and run it again.

3. **Review the diff.** `git diff content/story.md` shows which text changed, as Markdown, and `git diff content/` also lists any added or changed images. In a pull request, GitHub can show `story.md`'s diff rendered (the rich diff button on the file). The snapshot keeps only what the reader renders, so re-importing an unchanged story produces no diff.

4. **Commit, push and open a pull request.** Cloudflare builds a preview of the site with the new content, and comments on the pull request with its URL. Check the story there; push more commits if needed.

5. **Merge to publish.** Production rebuilds from `main` with the new story. To undo a publish, revert the merge.

Locally, `npm run dev` shows whatever `content/story.json` holds, so you can also look before pushing.

## Trying changes without publishing

Nothing reaches production until it's merged into `main`, so any branch can be a test:

- **Content only:** import on a branch, push it, and look at its preview. Every pushed branch gets one, with or without a pull request. Re-import and push to update it. If you decide not to publish, delete the branch or close the pull request.
- **Content and demos together:** put both on one branch. Demos embedded in the story render from the preview's own code, so the preview shows the new demo inside the current story. Notion's own embeds keep pointing at the production demos until you merge.
- **Shipping only part of it:** keep re-imports on `content/…` branches, and code changes on their own branches. That way you can merge a code change without publishing a test import, or the other way round.
- **Merged pull requests show their deploy.** When Cloudflare starts deploying `main`, the pull request that was merged gets a `deploying` label, replaced by `deployed` once the change is live, or `deploy failed`. Cloudflare's build log is linked from the check on the merge commit.
- **Mixed pull requests get flagged.** If a pull request changes both `content/` and anything else, a check labels it `content + code` and comments on it, since merging it publishes both. It's only a warning: merge anyway if that's what you want.
- **Locally, without pushing:** `npm run import:notion`, then `npm run dev`. `git restore content/` puts the committed story back (`git clean -f content/images/` removes newly downloaded images). This is the only way to look at a draft without making it public.

## Good to know

- **Everything pushed is public.** The repository is open source, so a pushed branch's story, and its preview build, can be read by anyone who finds them, even before merging. Previews are kept out of search engines (by robots.txt) but aren't secret.
- **The Markdown copy** (`content/story.md`) exists only for readable diffs: the site never reads it, and edits to it are overwritten by the next import. Dynamic numbers appear as `<dynamic-content expr="base tone + octave">400Hz</dynamic-content>`, so a changed expression shows in the diff; GitHub's rendered view shows only the number, so a change to an expression alone shows only in the normal diff. Demos are links with their settings spelled out. If `story.json` changes some other way, such as resolving a merge conflict in it, `npm run render:markdown` brings `story.md` back in line, and `npm test` checks that the two match.
- **What's in the snapshot:** each block's ID, type, content and children; the title; and the annotations (below). Other comments, edit times and editor IDs are left out.
- **Annotations** are comments that tell the site to do something with the words they're on. They all take one form, `Name: body`, or `Name (attributes): body`: a name of one to three words, in any case; optionally, attributes in parentheses, separated by semicolons, each a flag (`sic`) or a key and value (`use: scale`, `also: fifth, P5`); and after the colon, the body, which can be empty. Only a discussion's first comment counts: replies are discussion, never published. Every annotation is saved, including kinds the site doesn't know yet, so a new kind works as soon as the site learns it, with no re-import. That also means every comment of that form is published, so keep private notes in another form, or in replies. The kinds the site knows are `Footnote:`, `Glossary:`, `Unreleased:`, `Dynamic:` and `Units:`, below (src/annotations.ts).
- **Glossary terms.** To define a term, select its words where the story introduces it, e.g. "perfect fifth", and comment with `Glossary: ` and the definition. The selected words name the entry, in the singular: a comment on "perfect fifths" makes the entry "perfect fifth". To name it differently, e.g. "scale" when the words are "scales", say so in parentheses: `Glossary (use: scale): …`. Other names for the term go there too, after `also:`, and open it as well: `Glossary (also: fifth, P5): …`, or both, separated by a semicolon: `Glossary (use: perfect fifth; also: fifth, P5): …`. With `use:`, the selected words become another name, unless they're just its plural. On the site, every use of the term then opens its definition in a popup: in the story (not in headings, links or code), in footnotes, and in other definitions, where a term opens in the same popup with a back button. Uses are found in any case and in the plural ("Perfect fifths", "frequencies", "pitches"). Plurals follow simple English rules; where they go wrong for a term, add `(sic)` (e.g. `Glossary (sic): …`, or `Glossary (sic; also: …): …`), and the entry is named exactly as selected and found only as written. They aren't marked, so they don't distract; they're highlighted on hover. Words with a footnote open the footnote instead, which then links to the glossary entry for any term among them. Using a name (or other name) for two terms, or commenting on a whole block rather than on words, stops the import.
- **A part on one page.** Comment `Flatten:` on a part's heading (e.g. "Review") to read the whole part as one page: its sections stay on it as headings, rather than each getting a page of its own, and the table of contents lists the part alone. Links to its sections go to their places on the part's page, and so do the sections' old addresses.
- **Pages of their own.** A page embedded directly in the story's page in Notion (e.g. "About the Fake Story of Music", at its end) isn't part of the story on the site. It gets a page of its own, at its title's address (e.g. `/about-the-fake-story-of-music/`), linked from the foot of the contents menu, under Glossary. Footnotes, glossary terms and other annotations work in it as in the story. Pages nested any deeper aren't supported.
- **Parts that aren't ready yet.** Comment `Unreleased:` on a part's heading (e.g. "Part 4: Notation"), on words in it or on the whole heading. (It used to be `Coming soon`; the import now stops on that, so a part can't be released by mistake.) The part's page then keeps its heading and introduction, followed by a "🚧 Coming soon" callout listing its sections' titles, and its sections are hidden. The table of contents still lists them, and links to them, old ones included, open the part's page. The sections are still in the site, though: add `?unreleased` to any address to show them, e.g. to review a part while polishing it. That lasts for the rest of the browser tab, and works in production too; `?unreleased=0` (or the callout's "Hide them") hides them again. On preview builds, the dev menu (the wrench in the header) has an On/Off switch for the same thing, next to a link to the build's pull request. A single section in a released part can be marked the same way, on its heading: it keeps its page, showing its heading and the callout, and its content is hidden the same way. Resolve the comment and republish to release the part or section.
- **Numbers that follow the reader's tone.** To make a number in the text follow the reader's base tone, comment on it in Notion with `Dynamic: ` and an expression for it relative to the base tone, e.g. `Dynamic: base tone + octave` on "400Hz". Intervals stack up (`+`) or down (`-`): `octave`, `perfect fifth` and `perfect fourth`, optionally counted (`2 octaves`). Other intervals, from `minor second` to `major seventh` (and `augmented fourth`, `diminished fifth`), differ between tunings, so they name one: `Pythagorean major second` (stacked fifths, 9:8), `just major third` (simple ratios, 5:4; `pure` also works) or `12tet major third` (equal temperament; also `12-TET` or `equal-tempered`). Without a tuning, the import stops and asks for one. The site then shows the number for the reader's base tone, in the text's own style, with a dotted underline. The import checks that each expression matches its number at the default 200 Hz, so a typo stops the import instead of publishing a wrong number.
- **Pitch distances in octaves or cents.** Readers see pitch distances in octaves by default, and can switch to cents in the controls menu (Pitch distance). Write them in cents, as before: the site finds a number with its unit, "702 cents", "a 90 cent gap", "+204¢", or several sharing one, "90 and 114 cents", and shows it in the reader's units ("0.585 octaves", "a 0.075 octave gap", "+0.170 oct"), to three decimal places (one more for each the cents have), and whole octaves as they are ("1 octave"). A number without its unit (e.g. in a table under a "cents" heading), or the word on its own ("measured in cents"), isn't changed. Where that reads wrong, comment on the words with `Units: ` and one of three: `as written` keeps them as written for every reader (e.g. "an octave is 1200 cents wide", defining the cent); `cents only` and `octaves only` show them only to readers using those units, so a passage can be written both ways, side by side in Notion. On the site, the other version is hidden.
- **Images** are downloaded by the import into `content/images/`, named after their block, and committed with the story. The site serves its own copies, since Notion's links to uploaded files expire within the hour. Images the story no longer uses are deleted. An image's caption is also its text alternative for screen readers, so the import lists any image without one.
- **Before the first import**, there's no `content/story.json`, and the site shows the invented fixture story (`src/fixture.ts`).
