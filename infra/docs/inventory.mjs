import ts from 'typescript';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
const read = (f) => readFileSync(f, 'utf8');
const files = (dir) =>
  readdirSync(dir, { recursive: true })
    .filter((f) => /\.(ts|tsx|mjs)$/.test(f) && !f.includes('.test.') && !f.includes('/prototype/'))
    .sort()
    .map((f) => dir + '/' + f);
function table(labels, rows) {
  assert(rows.length);
  return [labels, labels.map(() => '---'), ...rows]
    .map((row) => '| ' + row.join(' | ') + ' |')
    .join('\n');
}
export function database() {
  const list = readdirSync('apps/api/migrations')
    .filter((f) => f.endsWith('.sql'))
    .sort();
  const registry = read('apps/api/src/db/migrate.ts');
  const entries = [...registry.matchAll(/\[(\d+),\s*'([^']+\.sql)'\]/g)];
  assert.deepEqual(
    entries.map((m) => m[2]),
    list,
    'Register every migration in file order'
  );
  return table(
    ['Migration', 'New tables or change'],
    list.map((file, i) => {
      assert.equal(+entries[i][1], i + 1);
      assert.equal(parseInt(file), i + 1);
      const path = 'apps/api/migrations/' + file;
      const names = [...read(path).matchAll(/create\s+table\s+(\w+)/gi)].map((m) => m[1]);
      return [
        '[' + file + '](../../' + path + ')',
        names.join(', ') || file.slice(4, -4).replaceAll('_', ' ')
      ];
    })
  );
}
function decorators(node) {
  return (ts.getDecorators(node) ?? []).map((d) => d.expression).filter(ts.isCallExpression);
}
function pathOf(call) {
  const arg = call.arguments[0];
  if (!arg) return '';
  assert(ts.isStringLiteral(arg), 'Document nonliteral paths explicitly');
  return arg.text;
}
export function api() {
  const rows = [];
  for (const file of files('apps/api/src')) {
    const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
    const imports = [];
    for (const stmt of source.statements) {
      if (
        ts.isImportDeclaration(stmt) &&
        stmt.moduleSpecifier.text.startsWith('@footballfan/contracts')
      ) {
        const names = stmt.importClause?.namedBindings;
        if (names && ts.isNamedImports(names))
          for (const entry of names.elements)
            if (!entry.isTypeOnly && !stmt.importClause.isTypeOnly) imports.push(entry.name.text);
      }
      if (!ts.isClassDeclaration(stmt)) continue;
      const ctrl = decorators(stmt).find((c) => c.expression.getText() === 'Controller');
      if (!ctrl) continue;
      for (const method of stmt.members.filter(ts.isMethodDeclaration)) {
        for (const route of decorators(method).filter((c) =>
          /^(Get|Post|Put|Patch|Delete|Head|Options|All)$/.test(c.expression.getText())
        )) {
          const path = '/' + [pathOf(ctrl), pathOf(route)].filter(Boolean).join('/');
          const body = method.getText();
          const names = imports.filter((n) => new RegExp('\\b' + n + '\\b').test(body));
          const guards = [...decorators(stmt), ...decorators(method)]
            .filter((c) => c.expression.getText() === 'UseGuards')
            .flatMap((c) => c.arguments.map((a) => a.getText()));
          if (body.includes('req.moderator')) guards.push('moderator');
          rows.push([
            route.expression.getText().toUpperCase(),
            path,
            '[' + method.name.getText() + '](../../' + file + ')',
            guards.join(', ') || '—',
            names.join(', ') || '—'
          ]);
        }
      }
    }
  }
  assert.equal(new Set(rows.map((r) => r[0] + r[1])).size, rows.length);
  return table(
    ['Method', 'Path', 'Handler', 'Guards and role checks', 'Direct contract references'],
    rows
  );
}
export function environment() {
  const keys = new Set();
  for (const path of [
    ...[
      'apps/api/src',
      'apps/web/src',
      'apps/worker/src',
      'packages/config/src',
      'packages/observability/src'
    ].flatMap(files),
    'apps/web/scripts/serve.mjs'
  ]) {
    const body = read(path);
    for (const m of body.matchAll(/\benv\.([A-Z][A-Z_0-9]*)/g)) keys.add(m[1]);
    for (const m of body.matchAll(/(?:const|let)\s*\{([^{}]+)\}\s*=\s*(?:process\.)?env\b/g))
      for (const field of m[1].split(',')) {
        const key = field.trim().split(/[:\s]/)[0];
        if (key) keys.add(key);
      }
  }
  for (const m of read('.env.example').matchAll(/^(?:# *)?([A-Z_0-9]+)=/gm)) keys.add(m[1]);
  for (const m of read('packages/config/src/index.ts').matchAll(/^  ([A-Z_0-9]+): z/gm))
    keys.add(m[1]);
  return [...keys].sort();
}
