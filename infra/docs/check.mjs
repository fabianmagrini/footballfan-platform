import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import assert from 'node:assert/strict';
const read = (p) => readFileSync(p, 'utf8');
const manifests = [
  '.',
  ...['apps', 'packages'].flatMap((dir) => readdirSync(dir).map((d) => dir + '/' + d))
]
  .filter((dir) => existsSync(dir + '/package.json'))
  .map((dir) => JSON.parse(read(dir + '/package.json')));
const workspace = new Map(manifests.map((p) => [p.name, p.scripts]));

const files = ['.', 'docs', '.github', 'evaluations'].flatMap((dir) =>
  readdirSync(dir, { recursive: dir !== '.' })
    .filter((f) => f.endsWith('.md'))
    .map((f) => dir + '/' + f)
);
const clean = (s) => s.replace(/^[ \t]*```[^]*?^[ \t]*```.*$/gm, '');
function anchors(body) {
  const seen = new Set();
  for (const [, title] of clean(body).matchAll(/^#+ +(.+)$/gm)) {
    const id = title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}_ -]/gu, '')
      .replaceAll(' ', '-');
    let key = id,
      i = 0;
    while (seen.has(key)) key = id + '-' + ++i;
    seen.add(key);
  }
  return seen;
}
export function checkFile(file, body) {
  for (const [, url] of clean(body).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:)/.test(url)) continue;
    const [path, anchor] = decodeURIComponent(url).split('#');
    const dest = path ? resolve(dirname(file), path) : resolve(file);
    assert(!relative('.', dest).startsWith('..') && existsSync(dest), file + ' missing ' + url);
    if (anchor)
      assert(anchors(path ? read(dest) : body).has(anchor), file + ' stale anchor ' + url);
  }

  for (const [, pkg, name] of body.matchAll(
    /(?:^|\x60|&& |; |\$ )pnpm (?:--silent )?(?:--filter ([\w@/-]+) )?(?:run )?([\w:-]+)/gm
  )) {
    const scripts = pkg ? workspace.get(pkg) : manifests[0].scripts;
    assert(scripts, file + ' unknown workspace ' + pkg);
    if (['install', 'exec', 'add', 'audit', 'dlx', '--version'].includes(name)) continue;
    assert(Object.hasOwn(scripts, name), file + ' missing script ' + name);
  }
}
export function links() {
  for (const f of files) checkFile(f, read(f));
  console.log(files.length + ' Markdown files checked');
}
export function decisions(names, index) {
  const rows = [...index.matchAll(/\[(\d{4})\]\(\.\/([^)]+)\)/g)];
  assert.deepEqual(
    rows.map((m) => m[2]),
    names,
    'Update ADR catalogue'
  );
  rows.forEach(([, id, file], i) => {
    assert(+id === i + 1 && file.startsWith(id + '-'), 'Nonconsecutive ADR ' + id);
  });
  for (const [, id] of index.matchAll(/\b(\d{4})\b/g))
    assert(
      rows.some((r) => r[1] === id),
      'Unknown ADR ' + id
    );
}
export function trace(spec, map) {
  const sections = [...spec.matchAll(/^## (\d+)\. /gm)].map((m) => +m[1]);
  const scenarios = spec
    .split('## 19.')[1]
    .split('## 20.')[0]
    .match(/^- Given /gm);
  const [overview, launch] = map.split('## Launch scenarios');
  const ids = (s) => [...s.matchAll(/^\|\s*(\d+)\s*\|/gm)].map((m) => +m[1]);
  assert.deepEqual(ids(overview), sections, 'Update specification map');
  assert.deepEqual(
    ids(launch),
    scenarios.map((_, i) => i + 1),
    'Update acceptance scenarios'
  );
}
export function architecture(manifests, body) {
  for (const manifest of manifests) {
    const name = manifest.name.split('/').at(-1);
    const internal = Object.keys(manifest.dependencies ?? {})
      .filter((n) => n.startsWith('@footballfan/'))
      .map((n) => n.slice(13))
      .sort();
    if (manifest.name.startsWith('@footballfan/')) {
      assert(
        body.includes('`' + name + '` → ' + (internal.join(', ') || 'none') + '.'),
        'Update direct workspace dependencies for ' + manifest.name
      );
    }
  }
}
export function coverage() {
  architecture(manifests, read('docs/ARCHITECTURE.md'));
  const adr = readdirSync('docs/adr')
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort();
  decisions(adr, read('docs/adr/README.md'));
  trace(read('football-intelligence-platform-spec.md'), read('docs/product/TRACEABILITY.md'));
  const home = read('docs/README.md');
  for (const file of files.filter((f) =>
    /^docs\/(architecture|development|deployment|operations|product)\//.test(f)
  )) {
    assert(home.includes('(' + file.slice(5) + ')'), 'Missing handbook link ' + file);
  }
  console.log(adr.length + ' ADRs, specification mapping and handbook navigation checked');
}
