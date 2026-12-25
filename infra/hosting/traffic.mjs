import assert from 'node:assert/strict';
export const host = 'staging.footballfan.com.au';
export async function switchTraffic(from, to, { probe, apply, settle }) {
  assert.deepEqual([from, to].sort(), ['blue', 'green']);
  await probe('https://' + from + '.' + host);
  await probe('https://' + to + '.' + host);
  await apply(from, to);
  try {
    await settle(to);
    await probe('https://' + host);
  } catch (error) {
    await apply(to, from);
    await settle(from);
    await probe('https://' + host);
    throw new Error('Traffic rolled back after failed probe', { cause: error });
  }
}
