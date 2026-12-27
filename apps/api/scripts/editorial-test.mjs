import 'reflect-metadata';
import { Community } from '../dist/community/community.js';
const community = process.argv.includes('--community');
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { generateKeyPair, exportSPKI, SignJWT } from 'jose';
import { Test } from '@nestjs/testing';
import postgres from 'postgres';
import { AppModule } from '../dist/app.module.js';
import { Workflow } from '../dist/editorial/workflow.js';
import { PostgresStories } from '../dist/db/repository.js';
import { StoryRepository } from '../dist/story.repository.js';
import { migrate } from '../dist/db/migrate.js';
import { seed } from '../dist/db/seed.js';

if (!process.env.TEST_DATABASE_URL) throw Error('Set TEST_DATABASE_URL to a disposable database');
const admin = postgres(process.env.TEST_DATABASE_URL, { onnotice: () => {} });
try {
  for (const browser of ['chromium', 'firefox', 'webkit']) await run(browser);
} finally {
  await admin.end();
}
async function run(browser) {
  const schema = 'browser_' + crypto.randomUUID().replaceAll('-', '');
  const db = postgres(process.env.TEST_DATABASE_URL, { connection: { search_path: schema } });
  const pair = await generateKeyPair('RS256');
  process.env.EDITOR_PUBLIC_KEY = await exportSPKI(pair.publicKey);
  process.env.EDITOR_ISSUER = 'browser-test';
  const token = await new SignJWT({ role: 'editor', amr: ['mfa'] })
    .setSubject('test-editor')
    .setIssuer('browser-test')
    .setAudience('footballfan-editorial')
    .setIssuedAt()
    .setExpirationTime('5m')
    .setProtectedHeader({ alg: 'RS256' })
    .sign(pair.privateKey);
  process.env.COMMUNITY_ISSUER = 'browser-test';
  process.env.COMMUNITY_PUBLIC_KEY = process.env.EDITOR_PUBLIC_KEY;
  process.env.COMMUNITY_SUBMISSIONS_ENABLED = 'true';
  const member = (role) =>
    new SignJWT({ role, email_verified: true, amr: ['mfa'] })
      .setSubject('test-' + role)
      .setIssuer('browser-test')
      .setAudience('footballfan-community')
      .setIssuedAt()
      .setExpirationTime('5m')
      .setProtectedHeader({ alg: 'RS256' })
      .sign(pair.privateKey);
  let app;
  await admin`create schema ${admin(schema)}`;
  try {
    await migrate(db);
    await seed(db, !community);
    if (community) {
      await db`insert into stories(id,slug,state) values('duplicate','former-window','PUBLISHED')`;
      await db`insert into story_revisions select 'duplicate',1,material_at,body||'{"headline":"Duplicate window"}'::jsonb,support,approved_by,approved_at from story_revisions where story_id='story-matildas-window'`;
      await db`insert into revision_sources select 'duplicate',1,position,revision_id,role from revision_sources where story_id='story-matildas-window'`;
      await db`update stories set current_version=1 where id='duplicate'`;
    }
    if (!community) {
      process.env.AI_PROPOSALS_ENABLED = 'true';
      await db`update sources set allow_ai=true where method='fixture'`;
    }
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Community)
      .useValue(new Community(db, false))
      .overrideProvider(Workflow)
      .useValue(new Workflow(db, false))
      .overrideProvider(StoryRepository)
      .useValue(new PostgresStories(db))
      .compile();
    app = module.createNestApplication();
    await app.listen(3001, '127.0.0.1');
    const child = spawn(
      'pnpm',
      [
        '--filter',
        '@footballfan/web',
        'exec',
        'playwright',
        'test',
        '--config',
        'playwright.editorial.ts',
        '--browser',
        browser,
        ...(community ? ['community.spec.ts', 'identity.spec.ts'] : ['workflow.spec.ts'])
      ],
      {
        stdio: 'inherit',
        env: {
          ...process.env,
          EDITOR_TEST_TOKEN: token,
          MEMBER_TOKEN: await member('contributor'),
          MOD_TOKEN: await member('moderator')
        }
      }
    );
    const [code] = await once(child, 'exit');
    if (code !== 0) process.exitCode = 1;
  } finally {
    await app?.close();
    await db.end();
    await admin`drop schema ${admin(schema)} cascade`;
  }
}
