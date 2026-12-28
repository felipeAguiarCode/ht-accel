// Publishes the built game (dist/) to GitHub Pages (R424): one commit on the branch `gh-pages`, which holds only that
// folder, pushed to `origin`. The working tree, the index and the current branch are not touched.
// usage: npm run build && npm run publish:pages   (--dry: makes the commit and pushes nothing)
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..'), site = join(root, 'dist'), branch = 'gh-pages';
for (const file of ['index.html', 'game.js', 'style.css']) if (!existsSync(join(site, file))) throw new Error(`dist/${file} is missing: run \`npm run build\` first`);
const index = join(tmpdir(), `pages-index-${process.pid}`);
const env = { ...process.env, GIT_INDEX_FILE: index };
const git = (args, options = {}) => execFileSync('git', args, { cwd: root, env, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'inherit'], ...options }).trim();
const known = name => { try { return git(['rev-parse', '--verify', '--quiet', name], { stdio: ['pipe', 'pipe', 'ignore'] }); } catch { return ''; } };
try {
  // Without it GitHub runs the site through Jekyll, which drops files and folders that start with an underscore.
  writeFileSync(join(site, '.nojekyll'), '');
  try { git(['fetch', '--quiet', 'origin', `+refs/heads/${branch}:refs/remotes/origin/${branch}`], { stdio: ['pipe', 'pipe', 'ignore'] }); } catch { /* the first time there is no such branch */ }
  // Byte for byte (no line-end conversion) and with the built files that .gitignore leaves out of the main branch.
  git(['-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', `--work-tree=${site}`, 'add', '--all', '--force', '.'], { cwd: site });
  const tree = git(['write-tree']), parent = known(`refs/remotes/origin/${branch}`);
  if (parent && known(`${parent}^{tree}`) === tree) { console.log('GitHub Pages already has this build.'); process.exit(0); }
  const from = git(['rev-parse', '--short', 'HEAD']);
  const commit = git(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', `build(pages): publica o jogo a partir de ${from}`]);
  console.log(`${git(['ls-files']).split('\n').length} files, commit ${commit.slice(0, 7)}`);
  if (!process.argv.includes('--dry')) { git(['push', 'origin', `${commit}:refs/heads/${branch}`]); console.log(`Published to origin/${branch}.`); }
} finally { rmSync(index, { force: true }); }
