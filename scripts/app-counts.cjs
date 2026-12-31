// Run from the project root. The commit hook only reads the Git index.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const mode = process.argv[2] || '--check';
if (!['--write', '--check', '--staged'].includes(mode)) throw Error('Unknown mode');
const staged = mode === '--staged';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const read = path => staged ? git('show', ':' + path) : fs.readFileSync(path, 'utf8');
const path = 'data/apps-manifest.json';
const source = read(path);
const manifest = JSON.parse(source);
const counts = { concept: 0, game: 0, application: 0 };
const ids = new Set();
const paths = new Set();
for (const app of manifest.apps) {
  if (!app.id || ids.has(app.id)) throw Error('Missing or duplicate ID: ' + app.id);
  if (!Object.hasOwn(counts, app.appType)) throw Error('Unknown type: ' + app.id);
  if (paths.has(app.path)) throw Error('Duplicate path: ' + app.path);
  ids.add(app.id);
  paths.add(app.path);
  counts[app.appType]++;
}
const files = staged ? git('ls-files', '-z', '--', 'apps').split('\0')
  : fs.readdirSync('apps', { recursive: true }).map(f => 'apps/' + f.replaceAll('\\', '/'));
const html = new Set(files.filter(f => /^apps\/(?!_template\/).*\.html$/i.test(f)));
for (const file of paths) if (!html.delete(file)) throw Error('Missing file: ' + file);
if (html.size) throw Error('Unregistered files: ' + [...html].join(', '));
for (const id of Object.keys(JSON.parse(read('data/app-guides.json')))) {
  if (!ids.has(id)) throw Error('Guide without app: ' + id);
}

const total = ids.size;
const summary = '**' + total + '개 고유 앱**(교과 수학 개념 ' + counts.concept +
  ' · 수학 게임 ' + counts.game + ' · 실생활 응용 ' + counts.application + ')';
const doc = read('README.md');
const pattern = /\*\*\d+개 고유 앱\*\*\(교과 수학 개념 [^)]+\)/;
if (!pattern.test(doc)) throw Error('README summary missing');
const nextDoc = doc.replace(pattern, summary);
const stale = manifest.total !== total || manifest.totalCount !== total ||
  JSON.stringify(manifest.counts) !== JSON.stringify(counts);
if (mode === '--write') {
  if (stale) {
    Object.assign(manifest, { total, totalCount: total, counts });
    const json = JSON.stringify(manifest, null, 2);
    fs.writeFileSync(path, source.includes('\r\n') ? json.replaceAll('\n', '\r\n') : json);
  }
  if (doc !== nextDoc) fs.writeFileSync('README.md', nextDoc);
} else if (stale || doc !== nextDoc) {
  throw Error('Run node scripts/app-counts.cjs --write and stage the updated files.');
}
console.log(summary);
