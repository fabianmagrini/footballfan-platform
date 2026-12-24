import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { restoreRequest } from './recovery.mjs';
const [point, action] = process.argv.slice(2);
assert.ok(['--plan', '--restore-staging'].includes(action));
const config = JSON.parse(
  execFileSync('terraform', ['output', '-json', 'drill'], {
    cwd: new URL('./aws/', import.meta.url)
  })
);
function aws(...args) {
  return JSON.parse(
    execFileSync('aws', [
      '--region',
      'ap-southeast-2',
      '--output',
      'json',
      '--no-cli-pager',
      ...args
    ])
  );
}
assert.equal(aws('sts', 'get-caller-identity').Account, config.account);
const [source] = aws(
  'rds',
  'describe-db-instances',
  '--db-instance-identifier',
  'ff-staging'
).DBInstances;
const request = restoreRequest(config, source, point);
if (action === '--plan') console.log(JSON.stringify(request, null, 2));
else {
  const { DBInstance: instance } = aws(
    'rds',
    'restore-db-instance-to-point-in-time',
    '--cli-input-json',
    JSON.stringify(request)
  );
  assert.equal(instance.DBInstanceIdentifier, request.TargetDBInstanceIdentifier);
  console.log(
    JSON.stringify({
      target: instance.DBInstanceIdentifier,
      point,
      status: instance.DBInstanceStatus
    })
  );
}
