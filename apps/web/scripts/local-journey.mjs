import { chromium, webkit, firefox } from '@playwright/test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { otp } from '../../api/scripts/local/test-otp.mjs';
const origin = process.env.FF_DEMO_CERT ? 'https://localhost:3000' : 'http://localhost:3000';
const engine = { chromium, webkit, firefox }[process.env.FF_DEMO_BROWSER || 'chromium'];
const browser = await engine.launch();
try {
  const page = await browser.newPage({
    baseURL: origin,
    ignoreHTTPSErrors: !!process.env.FF_DEMO_CERT && process.env.FF_TEST_SELF_SIGNED === '1'
  });
  page.setDefaultTimeout(6500);
  await page.route('**/*', (r) =>
    new URL(r.request().url()).origin === origin ? r.continue() : r.abort()
  );
  const api = page.request;
  const post = (url, data = {}, source = origin) =>
    api.post(url, { headers: { origin: source }, data });
  assert.equal(
    (await post('/demo/invite', { role: 'editor' }, 'https://wrong.invalid')).status(),
    403
  );
  assert.equal((await post('/demo/login', { role: 'reader' })).status(), 403);
  assert.equal((await api.get('/api/v1/feed')).status(), 401);
  for (const role of ['reader', 'contributor', 'moderator', 'editor', 'administrator']) {
    await page.goto('/demo');
    await page.selectOption('#role', role);
    await page.click('#invite');
    await page.locator('#login button:last-child').click();
    const staff = ['moderator', 'editor', 'administrator'].includes(role);
    let key, first;
    if (staff) {
      await page.locator('#factor').waitFor();
      if (role === 'moderator') {
        const previous = await page.locator('#key').innerText();
        await page.evaluate(() => {
          const now = Date.now();
          Date.now = () => now + 301000;
          document.dispatchEvent(new Event('visibilitychange'));
        });
        assert.equal(await page.locator('#key').innerText(), '');
        await page.click('#restart');
        await page.waitForFunction(
          () =>
            document.querySelector('#role').value === 'moderator' &&
            !document.querySelector('#login').hidden
        );
        await page.click('#login button:last-child');
        await page.locator('#factor').waitFor();
        assert.ok(previous !== (await page.locator('#key').innerText()));
      }
      key = await page.locator('#key').innerText();
      first = await otp(key);
      await page.fill('#code', first);
      await page.click('#factor button:last-child');
    }
    await page.waitForURL(origin + '/');
    await page.getByRole('link', { name: 'Latest', exact: true }).click();
    await page.getByRole('heading', { name: 'Latest stories' }).waitFor();
    await page.getByText('6 stories', { exact: true }).waitFor();
    const access = await (await api.get('/api/v1/identity/status')).json();
    assert.equal(access.participate, role !== 'reader');
    assert.equal(access.editorial, ['editor', 'administrator'].includes(role));
    assert.equal(access.moderator, role === 'moderator');
    if (access.editorial) await page.getByRole('link', { name: 'Editorial workspace' }).waitFor();
    if (role === 'reader') await page.getByText(/Read-only access/).waitFor();
    const area = ['editor', 'administrator'].includes(role) ? 'editorial' : 'community';
    const path = '/api/v1/auth/' + area;
    if (staff) {
      assert.equal((await post(path, { code: first })).status(), 403);
      while ((await otp(key)) === first) await delay(500);
      const result = await post(path, { code: await otp(key) });
      assert.equal(result.status(), 201);
      const { proof } = await result.json();
      if (area === 'editorial') {
        const queue = await api.get('/api/v1/admin/editorial/queue', {
          headers: { 'x-ff-session': proof }
        });
        assert.equal(queue.status(), 200);
        assert.match(await queue.text(), /Valley Athletic/);
      }
    } else {
      const session = await post(path);
      assert.equal(session.status(), role === 'reader' ? 403 : 201);
      if (role === 'contributor') {
        const { proof } = await session.json();
        assert.equal(
          (
            await api.get('/api/v1/admin/reports?page=0', { headers: { 'x-ff-session': proof } })
          ).status(),
          403
        );
      }
      assert.equal((await post('/api/v1/auth/editorial')).status(), 403);
    }
    await page.getByRole('button', { name: 'Leave private site' }).click();
    await page.waitForURL('**/sign-in');
    assert.equal((await api.get('/api/v1/feed')).status(), 401);
    console.log('Passed', role);
  }
  await page.goto('/demo');
  await page.locator('#login button:last-child').click();
  await page.waitForURL(origin + '/');
  assert.equal((await post('/api/v1/identity/revoke')).status(), 201);
  assert.equal((await api.get('/api/v1/feed')).status(), 401);
} finally {
  await browser.close();
}
