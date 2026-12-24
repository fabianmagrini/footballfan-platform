import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restoreRequest, measure } from './recovery.mjs';
const config = {
  account: '123456789012',
  source: 'arn:aws:rds:ap-southeast-2:123456789012:db:ff-staging',
  securityGroup: 'sg-12345678',
  subnet: 'private'
};
const point = '2026-12-23T01:00:00Z',
  now = Date.parse(point) + 600000;
const source = {
  DBInstanceArn: config.source,
  Engine: 'postgres',
  StorageEncrypted: true,
  PubliclyAccessible: false,
  TagList: [{ Key: 'Environment', Value: 'staging' }],
  DBSubnetGroup: { DBSubnetGroupName: 'private' },
  VpcSecurityGroups: [{ VpcSecurityGroupId: 'sg-2222' }],
  LatestRestorableTime: point
};
test('point-in-time restore is private and cannot replace the source', () => {
  const request = restoreRequest(config, source, point, now);
  assert.notEqual(request.SourceDBInstanceIdentifier, request.TargetDBInstanceIdentifier);
  assert.equal(request.PubliclyAccessible, false);
  assert.deepEqual(request.VpcSecurityGroupIds, [config.securityGroup]);
  for (const change of [
    { DBInstanceArn: 'production' },
    { StorageEncrypted: false },
    { PubliclyAccessible: true },
    { TagList: [] },
    { VpcSecurityGroups: [{ VpcSecurityGroupId: config.securityGroup }] }
  ])
    assert.throws(() => restoreRequest(config, { ...source, ...change }, point, now));
  for (const value of ['2026-12-23T01:01:00Z', '2026-12-20T01:00:00Z', 'invalid'])
    assert.throws(() => restoreRequest(config, source, value, now));
});
test('fail recovery outside either objective or for invalid chronology', () => {
  const timing = {
    lastVerifiedWrite: '2026-12-22T01:00:00Z',
    incident: point,
    verifiedService: '2026-12-23T05:00:00Z'
  };
  assert.equal(measure(timing).withinBudget, true);
  assert.equal(measure({ ...timing, verifiedService: '2026-12-23T05:00:01Z' }).withinBudget, false);
  assert.equal(
    measure({ ...timing, lastVerifiedWrite: '2026-12-22T00:59:59Z' }).withinBudget,
    false
  );
  assert.throws(() => measure({ ...timing, incident: 'bad' }));
});
