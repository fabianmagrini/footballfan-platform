import { databaseTransport } from '@footballfan/config';
import { IdentityController } from './auth/controller.js';
import { Sessions } from './auth/sessions.js';
import { validateIdentityRuntime } from './auth/auth0.js';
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
        const url = process.env.SESSION_DATABASE_URL;
        validateIdentityRuntime();
        return new Sessions(
          url ? postgres(url, { ...databaseTransport(url), max: 2, connect_timeout: 5 }) : undefined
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
