import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const rules = parse(readFileSync(new URL('../rules.yml', import.meta.url), 'utf8')).groups.flatMap(
  (g) => g.rules
);

// Only caller-supplied transport adapters can perform IO. Receipt IDs stay private.
export async function notify(rule, phase, time, channels, signal = AbortSignal.timeout(3000)) {
  const definition = rules.find((r) => r.alert === rule);
  if (
    !definition ||
    !['firing', 'resolved'].includes(phase) ||
    !Number.isSafeInteger(time) ||
    time < 0 ||
    time > 8640000000000000
  )
    throw Error('Invalid notification');
  const { team, severity } = definition.labels;
  const required = severity === 'page' ? ['mobile', 'email'] : ['email'];
  const message = Object.freeze({
    service: 'footballfan',
    rule,
    severity,
    phase,
    time: new Date(time).toISOString()
  });
  const results = await Promise.all(
    required.map(async (channel) => {
      const id = randomUUID();
      let cancel;
      const deadline = new Promise((resolve) => {
        cancel = () => resolve(null);
      });
      signal.addEventListener('abort', cancel, { once: true });
      try {
        signal.throwIfAborted();
        const receipt = await Promise.race([channels[channel](message, id, signal), deadline]);
        return (
          !signal.aborted &&
          receipt?.id === id &&
          receipt.channel === channel &&
          receipt.accepted === true
        );
      } catch {
        return false;
      } finally {
        signal.removeEventListener('abort', cancel);
      }
    })
  );
  return {
    team,
    phase,
    rule,
    status: results.every(Boolean) ? 'delivered' : 'escalate',
    missing: required.filter((_, i) => !results[i])
  };
}

// Do not equate a provider receipt with human acknowledgement.
export function responseAction(result, { acknowledged = false, recovered = false } = {}) {
  if (result.status !== 'delivered') return 'escalate';
  if (result.phase === 'firing') return acknowledged === true ? 'investigate' : 'acknowledge';
  return recovered === true && acknowledged === true ? 'close' : 'verify';
}
