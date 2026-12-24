import { postgres, vector } from './security/upstream.mjs';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

const image = process.argv[2] ?? 'footballfan-postgres:17-vector1';
const docker = (...args) =>
  execFileSync('docker', args, {
    encoding: 'utf8',
    timeout: 60000,
    stdio: ['ignore', 'pipe', 'pipe']
  }).trim();
const arch = docker('image', 'inspect', '--format', '{{.Architecture}}', image);
const id = docker(
  'run',
  '--pull=never',
  '--platform',
  'linux/' + arch,
  '--rm',
  '-d',
  '--network',
  'none',
  '--mount',
  'type=bind,src=' +
    resolve('infra/docker/postgres/init.sql') +
    ',dst=/docker-entrypoint-initdb.d/001-extensions.sql,readonly',
  '-e',
  'POSTGRES_PASSWORD=' + randomUUID(),
  image
);
try {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (docker('inspect', '--format', '{{.State.Health.Status}}', id) === 'healthy') break;
    await delay(500);
  }
  assert.equal(docker('inspect', '--format', '{{.State.Health.Status}}', id), 'healthy');
  assert.equal(docker('exec', id, 'id', '-un'), 'postgres');
  docker('exec', id, 'sh', '-ec', '! command -v gosu && ! command -v gcc && ! command -v make');
  const sql = (query) =>
    docker('exec', id, 'psql', '-v', 'ON_ERROR_STOP=1', '-XqAt', '-U', 'postgres', '-c', query);
  assert.equal(sql('show server_version').split(' ')[0], postgres);
  assert.equal(sql("select extversion from pg_extension where extname='vector'"), vector);
  assert.equal(sql("select '[0,0]'::halfvec <-> '[3,4]'::halfvec"), '5');
  assert.equal(
    sql(`create table samples(id int primary key, embedding vector(2));
 insert into samples values(1,'[2,1]'),(2,'[3,4]');
 create index on samples using hnsw(embedding vector_l2_ops);
 set enable_seqscan=off;
 select id from samples order by embedding <-> '[3,3]' limit 1`),
    '2'
  );
  console.log(
    JSON.stringify({
      image,
      arch,
      postgres: sql('show server_version'),
      vector,
      health: 'passed'
    })
  );
} catch (error) {
  execFileSync('docker', ['logs', '--tail', '14', id], { stdio: 'inherit' });
  throw error;
} finally {
  docker('stop', '--time', '3', id);
}
