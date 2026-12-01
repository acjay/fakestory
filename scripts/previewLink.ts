/**
 * On a preview build, a link back to its pull request, for the links menu.
 * Cloudflare's builds name their branch in WORKERS_CI_BRANCH; the build asks
 * GitHub which pull request that branch belongs to. If GitHub doesn't say
 * (no pull request yet, or no answer in time), the link searches GitHub for
 * the branch's pull requests instead. Production (`main`) and local builds get
 * none.
 */

export type PreviewLink = { url: string; label: string };

const REPOSITORY = 'acjay/fakestory';

export async function previewLink(): Promise<PreviewLink | null> {
  const branch = process.env.WORKERS_CI_BRANCH;
  if (!branch || branch === 'main') {
    return null;
  }

  const search: PreviewLink = {
    url: `https://github.com/${REPOSITORY}/pulls?q=${encodeURIComponent(`is:pr head:${branch}`)}`,
    label: 'Pull requests for this branch',
  };

  try {
    const owner = REPOSITORY.split('/')[0];
    const response = await fetch(
      `https://api.github.com/repos/${REPOSITORY}/pulls?state=all&per_page=1&head=${owner}:${encodeURIComponent(branch)}`,
      {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'fakestory-build' },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!response.ok) {
      return search;
    }

    // The newest first, if the branch has had more than one.
    const [pull] = (await response.json()) as { number: number; html_url: string }[];
    return pull ? { url: pull.html_url, label: `Pull request #${pull.number}` } : search;
  } catch {
    return search;
  }
}
