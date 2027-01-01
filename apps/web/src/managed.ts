import { authorizationTarget, accountStatus, enrolledSeed } from '@footballfan/contracts/browser';
import { sessionReceipt } from '@footballfan/contracts';

async function call(path: string, body?: unknown) {
  const response = await fetch('/api/v1/' + path, {
    method: body ? 'POST' : 'GET',
    credentials: 'same-origin',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
    ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {})
  });
  if (!response.ok) throw Error(String(response.status));
  return response.json() as Promise<unknown>;
}
export async function google(invitation: string) {
  const target = authorizationTarget.parse(
    await call('identity/start', invitation ? { invitation } : {})
  );
  location.assign(target.url);
}
export async function capabilities() {
  return accountStatus.parse(await call('identity/status'));
}
export async function checkEnrollment() {
  return accountStatus.parse(await call('identity/status')).enrolled;
}
export async function setup(ticket: string) {
  const { uri, expiresAt } = enrolledSeed.parse(await call('identity/enroll', { ticket }));
  const key = new URL(uri).searchParams.get('secret');
  if (!key) throw Error();
  return { key, expiresAt };
}
export async function confirm(code: string) {
  await call('identity/confirm', { code });
  location.replace('/sign-in?complete=1');
}
export async function revokeDevices() {
  await call('identity/revoke', {});
  location.replace('/sign-in');
}
function challenge() {
  return new Promise<string>((resolve, reject) => {
    const modal = document.createElement('dialog');
    modal.setAttribute('aria-label', 'Verify staff access');
    const form = document.createElement('form');
    form.method = 'dialog';
    const label = document.createElement('label');
    label.textContent = 'Enter a new authenticator code';
    const input = document.createElement('input');
    input.inputMode = 'numeric';
    input.autocomplete = 'one-time-code';
    input.pattern = '[0-9]{6}';
    input.required = true;
    const ok = document.createElement('button');
    ok.value = 'verify';
    ok.textContent = 'Verify';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'Cancel';
    cancel.onclick = () => modal.close();
    label.append(input);
    form.append(label, ok, cancel);
    modal.append(form);
    modal.onclose = () => {
      modal.remove();
      if (modal.returnValue === 'verify') resolve(input.value);
      else reject(Error('Cancelled'));
    };
    document.body.append(modal);
    modal.showModal();
    input.focus();
  });
}
export async function exchange(area: 'reader' | 'community' | 'editorial') {
  const staff =
    area === 'editorial' ||
    (area === 'community' && accountStatus.parse(await call('identity/status')).moderator);
  const response = await call('auth/' + area, staff ? { code: await challenge() } : {});
  return area === 'reader' ? '' : 'session:' + sessionReceipt.parse(response).proof;
}
