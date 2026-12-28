import { databaseTransport } from '@footballfan/config';
import { IdentityController } from './auth/controller.js';
import { Sessions } from './auth/sessions.js';
import { managed, createIdentity } from './auth/managed.js';
import { BetterController } from './auth/better.controller.js';
import { Admission } from './auth/admission.js';
import { Scope } from './auth/scope.js';
import { identityPool } from './auth/pool.js';
import { operatingProfile } from '@footballfan/contracts/profiles';
import { Readiness } from './telemetry.js';
import { DiscussionController, CommunityController } from './community/controller.js';
import { Community } from './community/community.js';
import { MemberAccess } from './community/access.js';
import { ThrottlerModule } from '@nestjs/throttler';
import postgres from 'postgres';
import { Workflow } from './editorial/workflow.js';
import { EditorialController } from './editorial/editorial.controller.js';
import { EditorAccess } from './editorial/access.js';
import { loadRuntimeConfig } from '@footballfan/config';
import { openRepository } from './db/repository.js';
import { PublicStories } from './public-stories.js';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { InMemoryStoryRepository, StoryRepository } from './story.repository.js';

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }])],
  controllers: [
    IdentityController,
    BetterController,
    Readiness,
    AppController,
    EditorialController,
    CommunityController,
    DiscussionController
  ],
  providers: [
    {
      provide: Sessions,
      useFactory: () => {
        const config = managed();
        if (!config) return new Sessions();
        const url = config.SESSION_DATABASE_URL;
        const db = postgres(url, { ...databaseTransport(url), max: 1, connect_timeout: 5 });
        const schema =
          process.env.NODE_ENV === 'test' &&
          ['localhost', '127.0.0.1'].includes(new URL(config.IDENTITY_DATABASE_URL).hostname)
            ? new URL(url).searchParams.get('search_path')
            : null;
        const pool = identityPool(
          config.IDENTITY_DATABASE_URL,
          schema ? schema + '_identity' : undefined
        );
        return new Sessions(
          db,
          new Scope(createIdentity(config, new Admission(db, config.FF_PROFILE), pool))
        );
      }
    },
    MemberAccess,
    {
      provide: Community,
      useFactory: () => {
        const url = process.env.COMMUNITY_DATABASE_URL ?? process.env.DATABASE_URL;
        return url
          ? new Community(
              postgres(url, {
                ...databaseTransport(url),
                max: operatingProfile(process.env.FF_PROFILE).pool,
                connect_timeout: 5
              }),
              process.env.NODE_ENV === 'production'
            )
          : null;
      }
    },
    EditorAccess,
    {
      provide: Workflow,
      useFactory: () => {
        const url = process.env.EDITOR_DATABASE_URL ?? process.env.DATABASE_URL;
        return url
          ? new Workflow(
              postgres(url, {
                ...databaseTransport(url),
                max: operatingProfile(process.env.FF_PROFILE).pool,
                connect_timeout: 5
              }),
              process.env.NODE_ENV === 'production'
            )
          : null;
      }
    },
    PublicStories,
    {
      provide: StoryRepository,
      useFactory: () => {
        const config = loadRuntimeConfig(process.env);
        if (config.DATABASE_URL)
          return openRepository(config.DATABASE_URL, config.NODE_ENV === 'production');
        if (config.NODE_ENV === 'production') throw Error('DATABASE_URL required in production');
        return new InMemoryStoryRepository();
      }
    }
  ]
})
export class AppModule {}
