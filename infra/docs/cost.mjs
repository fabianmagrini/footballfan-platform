import { estimate } from '../profiles/cost.mjs';
import { estimate as identity } from '../identity/cost.mjs';
import { operatingProfile } from '../../packages/contracts/dist/profiles.js';
import rates from '../profiles/rates.json' with { type: 'json' };
export function costs() {
  const rows = ['personal', 'beta', 'production'].map((name) => {
    const p = operatingProfile(name),
      c = estimate(p),
      fee = identity(name).better;
    const total = c.monthly + fee / rates.usdPerAud;
    const money = (n) => n.toFixed(2);
    return (
      '| ' +
      [
        name,
        p.members,
        p.slots,
        p.target,
        p.alerts.join(', '),
        ...[
          c.monthly,
          c.withoutAllowances,
          total,
          total * 12,
          total * rates.usdPerAud,
          total * rates.usdPerAud * 12
        ].map(money)
      ].join(' | ') +
      ' |'
    );
  });
  return [
    '| Profile | Seats | Slots | Target AUD | Alerts AUD | Cloud AUD | No allowances AUD | Combined AUD | Annual AUD | Combined USD | Annual USD |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows
  ].join('\n');
}
