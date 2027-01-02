import { report } from './personal-report.mjs';

const percent = (n) => (n === null ? 'N/A' : (100 * n).toFixed(1) + '%');
const duration = ({ meanMs, samples }) =>
  samples ? (meanMs / 60000).toFixed(1) + ' min (' + samples + ')' : 'N/A';
const fields = [
  ['Incidents', 'total'],
  ['Critical incidents', 'critical'],
  ['Human responses due', 'humanDue'],
  ['On time', 'onTimeRate', percent],
  ['Missed deadlines', 'missed'],
  ['Still overdue', 'overdue'],
  ['Deadline not passed', 'notYetDue'],
  ['Mean acknowledgement', 'response', duration],
  ['Mean containment', 'containment', duration],
  ['Mean verified recovery', 'verification', duration],
  ['Automatic closures', 'automaticRate', percent],
  ['Failed notifications', 'failedNotifications'],
  ['Incomplete delivery', 'incidentsMissingDelivery'],
  ['Outstanding critical reviews', 'outstandingCriticalReviews']
];

// Only aggregate numbers, canonical UTC dates and static labels reach the document.
export function dashboard(input) {
  const r = report(input);
  const periods = [...r.rollingDays, r.lastMonth, r.priorMonth];
  const names = [
    '7 days',
    '30 days',
    '90 days',
    r.lastMonth.from.slice(0, 7),
    r.priorMonth.from.slice(0, 7)
  ];
  function table(key, label) {
    const headers = periods
      .map(
        (p, i) =>
          '<th scope="col">' + names[i] + (p.complete ? '' : '<br><small>Partial</small>') + '</th>'
      )
      .join('');
    const rows = fields
      .map(
        ([title, field, format = String]) =>
          '<tr><th scope="row">' +
          title +
          '</th>' +
          periods.map((p) => '<td>' + format(p[key][field]) + '</td>').join('') +
          '</tr>'
      )
      .join('');
    return (
      '<section><h2>' +
      label +
      '</h2><div role="region" tabindex="0" aria-label="' +
      label +
      ' comparison"><table><caption>Rolling windows and previous UTC months</caption><thead><tr><th scope="col">Measure</th>' +
      headers +
      '</tr></thead><tbody>' +
      rows +
      '</tbody></table></div></section>'
    );
  }
  return `<!doctype html><html lang="en-AU"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Personal incident review · FootballFan</title>
<style>
body{margin:auto;max-width:1100px;padding:3vw;background:#f1f6f4;color:#102c28;font:1rem/1.5 system-ui}
header{padding:1.5rem;background:#07342e;color:white;border-top:5px solid #84efa5}
h1,h2{margin:.5rem 0;line-height:1.15}header b{letter-spacing:.12em;color:#96f5bf;font-size:.85rem}
section{margin:2rem 0}div{overflow:auto;background:white;border:1px solid #c7dad3}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;white-space:nowrap}
caption{text-align:left;padding:.8rem}th,td{text-align:right;padding:.55rem .8rem;border-bottom:1px solid #dbe5df}
th:first-child{text-align:left;position:sticky;left:0;background:white;white-space:normal}
thead th,thead th:first-child{background:#dceee7}small{color:#81360b}
tr:hover td{background:#eaf8ef}@media print{div{overflow:visible}section{break-inside:avoid}table{font-size:8pt}th,td{padding:.2rem}}
</style>
<main><header><b>FOOTBALLFAN · OFFLINE REHEARSAL</b><h1>Personal incident review</h1>Snapshot cutoff · ${r.cutoff}</header>
<p>Partial periods lack full history. N/A means no eligible samples. Mean times show the sample count in parentheses. A late response remains a missed deadline. Automatic closures are excluded from human compliance.</p>
${table('all', 'All incidents')}${table('critical', 'Critical')}${table('routine', 'Routine')}</main></html>`;
}
