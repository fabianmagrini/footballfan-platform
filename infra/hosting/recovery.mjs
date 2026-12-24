import assert from 'node:assert/strict';

export function restoreRequest(config, source, point, now = Date.now()) {
  assert.match(config.account, /^[0-9]{12}$/);
  assert.equal(config.source, 'arn:aws:rds:ap-southeast-2:' + config.account + ':db:ff-staging');
  assert.equal(source.DBInstanceArn, config.source);
  assert.equal(source.Engine, 'postgres');
  assert.equal(source.StorageEncrypted, true);
  assert.equal(source.PubliclyAccessible, false);
  assert.ok(source.TagList.some((t) => t.Key === 'Environment' && t.Value === 'staging'));
  assert.equal(source.DBSubnetGroup.DBSubnetGroupName, config.subnet);
  assert.match(config.securityGroup, /^sg-[0-9a-f]+$/);
  assert.ok(!source.VpcSecurityGroups.some((g) => g.VpcSecurityGroupId === config.securityGroup));
  const time = Date.parse(point);
  assert.match(point, /Z$/);
  assert.ok(
    time <= Date.parse(source.LatestRestorableTime) && time <= now && now - time <= 86400000,
    'Restore point unavailable or older than 24h'
  );
  return {
    SourceDBInstanceIdentifier: 'ff-staging',
    TargetDBInstanceIdentifier: 'ff-staging-drill-' + now,
    DBInstanceClass: 'db.t4g.small',
    RestoreTime: new Date(time).toISOString(),
    DBSubnetGroupName: config.subnet,
    VpcSecurityGroupIds: [config.securityGroup],
    PubliclyAccessible: false,
    DeletionProtection: true,
    Tags: [
      { Key: 'Environment', Value: 'staging' },
      { Key: 'Purpose', Value: 'recovery-drill' }
    ]
  };
}

export function measure({ lastVerifiedWrite, incident, verifiedService }) {
  const lossSeconds = (Date.parse(incident) - Date.parse(lastVerifiedWrite)) / 1000;
  const recoverySeconds = (Date.parse(verifiedService) - Date.parse(incident)) / 1000;
  assert.ok(lossSeconds >= 0 && recoverySeconds >= 0, 'Invalid drill timing');
  return {
    lossSeconds,
    recoverySeconds,
    withinBudget: lossSeconds <= 86400 && recoverySeconds <= 14400
  };
}
