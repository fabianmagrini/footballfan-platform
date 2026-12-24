import assert from 'node:assert/strict';

export const postgres = '17.12';
export const vector = '1.0.0';

export function review(pg, tags, advisories) {
  const rows = pg.split(/<\/tr>/i).filter((row) => row.includes('CVE-'));
  assert.ok(rows.length > 0 && pg.includes('</html>'), 'Incomplete PostgreSQL security table');
  const fixes = rows.map((row) => {
    const match = row.match(/<td>[^<]*?\b17\.(\d+)\b[^<]*<\/td>/);
    assert.ok(match, 'Unrecognised PostgreSQL fixed-version field');
    return Number(match[1]);
  });
  const latest = Math.max(...fixes);
  assert.ok(
    latest <= Number(postgres.split('.')[1]),
    'Review PostgreSQL security fixes through 17.' + latest
  );
  assert.ok(Array.isArray(tags) && tags[0]?.name === 'v' + vector, 'Review pgvector upstream tags');
  assert.ok(
    Array.isArray(advisories) && advisories.length === 0,
    'Review published pgvector security advisories'
  );
  return { postgres, rows: rows.length, latestFix: '17.' + latest, vector, publishedAdvisories: 0 };
}
