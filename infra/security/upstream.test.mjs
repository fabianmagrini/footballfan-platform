import test from 'node:test';
import assert from 'node:assert/strict';
import { postgres, vector, review } from './upstream.mjs';
const page = '<tr><td>CVE-2026-12345</td><td>18.7, ' + postgres + ', 16.16</td></tr></html>';
const tags = [{ name: 'v' + vector }];
test('current versions pass and unknown or newer advisories block', () => {
  assert.equal(review(page, tags, []).latestFix, postgres);
  for (const bad of [
    '',
    page.replace(postgres, '17.999'),
    page.replace(postgres, 'pending'),
    page.slice(0, -7)
  ])
    assert.throws(() => review(bad, tags, []));
  for (const data of [null, {}, [{ ghsa_id: 'new' }]])
    assert.throws(() => review(page, tags, data));
  assert.throws(() => review(page, [{ name: 'v2.0.0' }], []));
});
