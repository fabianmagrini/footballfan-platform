// Local tooling only. Never imported by the application build.
import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { AsyncLocalStorage } from 'node:async_hooks';
import postgres from 'postgres';
import { prepare, demoSecret } from './database.mjs';
import { DemoAdmission, account, roles } from './roles.mjs';
import { AppModule } from '../../dist/app.module.js';
import { Scope } from '../../dist/auth/scope.js';
import { Sessions } from '../../dist/auth/sessions.js';
import { createIdentity } from '../../dist/auth/managed.js';
import { parent } from '../../dist/auth/factors.js';
import { ticketFor } from '../../dist/auth/recovery.js';

if (Boolean(process.env.FF_DEMO_CERT) !== Boolean(process.env.FF_DEMO_KEY))
  throw Error('Provide both demo PEM files');
export const origin = process.env.FF_DEMO_CERT ? 'https://localhost:3000' : 'http://localhost:3000';
export async function launch() {
  const url = await prepare();
  Object.assign(process.env, {
    NODE_ENV: 'test',
    FF_PROFILE: 'personal',
    WEB_ORIGIN: origin,
    DATABASE_URL: url,
    API_ORIGIN: 'http://127.0.0.1:3001',
    COMMUNITY_SUBMISSIONS_ENABLED: 'true'
  });
  const db = postgres(url, { max: 3 });
  const admission = new DemoAdmission(db);
  const service = createIdentity(
    {
      WEB_ORIGIN: origin,
      FF_IDENTITY_SECRET: demoSecret(),
      FF_GOOGLE_CLIENT_ID: 'offline-only',
      FF_GOOGLE_CLIENT_SECRET: 'offline-only',
      IDENTITY_DATABASE_URL: url
    },
    admission
  );
  const fixture = new AsyncLocalStorage();
  const google = (await service.auth.$context).socialProviders[0];
  google.validateAuthorizationCode = async () => {
    if (!fixture.getStore()) throw Error('Offline only');
    return { accessToken: 'fixture' };
  };
  google.getUserInfo = async () => {
    const user = fixture.getStore();
    return { user, data: { sub: user.id } };
  };
  const scope = new Scope(service);
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Sessions)
    .useValue(new Sessions(db, scope))
    .compile();
  const app = module.createNestApplication({ logger: false });
  app.enableShutdownHooks();
  await app.listen(3001, '127.0.0.1');
  return {
    app,
    async action(req) {
      const { role, invitation } = await req.json();
      const profile = account(role);
      if (new URL(req.url).pathname === '/demo/invite') {
        return Response.json({ invitation: await admission.invitation(role) });
      }
      if (invitation && !/^[a-zA-Z0-9_-]{43}$/.test(invitation)) throw Error('Invalid invitation');
      const start = await service.start(invitation || undefined);
      const state = new URL((await start.json()).url).searchParams.get('state');
      const callback = new URL('/api/v1/identity/callback/google', origin);
      callback.searchParams.set('code', 'offline');
      callback.searchParams.set('state', state);
      const cookie = start.headers
        .getSetCookie()
        .map((c) => c.split(';')[0])
        .join('; ');
      const result = await fixture.run(profile, () =>
        service.auth.handler(new Request(callback, { headers: { cookie } }))
      );
      if (result.headers.get('location') !== origin + '/sign-in') throw Error('Denied');
      const cookies = result.headers.getSetCookie();
      const headers = new Headers({
        origin,
        cookie: cookies.map((c) => c.split(';')[0]).join('; ')
      });
      const { user } = await parent(service, headers);
      if (user.email !== profile.email) throw Error('Wrong identity');
      const staff = roles.slice(2).includes(role);
      const ticket =
        staff && !user.twoFactorEnabled ? await ticketFor(db, user.id, 'local-demo') : null;
      const response = Response.json({ ticket });
      for (const value of cookies) response.headers.append('set-cookie', value);
      return response;
    }
  };
}
