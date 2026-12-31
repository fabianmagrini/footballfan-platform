import type { Server } from 'node:http';
import { Drain, installDrain } from './drain.js';
import { admission, maintenanceEnabled } from './maintenance.js';
import { setupTelemetry } from '@footballfan/observability';
import { trackRequest } from './db/request-stage.js';
import { CapacityFilter } from './db/capacity.js';
import { sidecarOnly } from './sidecar.js';
import { observe } from './telemetry.js';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { loadRuntimeConfig } from '@footballfan/config';
import { AppModule } from './app.module.js';

setupTelemetry('api');
const config = loadRuntimeConfig(process.env);
const held = maintenanceEnabled(process.env);
const app = await NestFactory.create(AppModule);
const drain = process.env.FF_PROFILE === 'personal' ? new Drain() : undefined;
if (drain) {
  app.use(admission(() => held || drain.draining));
  app.useGlobalInterceptors(drain);
}
app.enableCors({ origin: config.WEB_ORIGIN, credentials: true });
app.use(observe);
if ((process.env.FF_PROFILE ?? 'local') !== 'local') app.use(sidecarOnly);
if (process.env.FF_PROFILE === 'personal') {
  app.use(trackRequest);
  app.useGlobalFilters(new CapacityFilter(app.getHttpAdapter()));
}
if (!drain) app.enableShutdownHooks();
await app.listen(config.API_PORT, process.env.API_HOST ?? '0.0.0.0');
if (drain) installDrain(drain, app.getHttpServer() as Server, () => app.close());
