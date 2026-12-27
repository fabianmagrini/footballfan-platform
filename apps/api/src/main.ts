import { setupTelemetry } from '@footballfan/observability';
import { sidecarOnly } from './sidecar.js';
import { observe } from './telemetry.js';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { loadRuntimeConfig } from '@footballfan/config';
import { AppModule } from './app.module.js';

setupTelemetry('api');
const config = loadRuntimeConfig(process.env);
const app = await NestFactory.create(AppModule, {
  cors: { origin: config.WEB_ORIGIN, credentials: true }
});
app.use(observe);
if ((process.env.FF_PROFILE ?? 'local') !== 'local') app.use(sidecarOnly);
app.enableShutdownHooks();
await app.listen(config.API_PORT, process.env.API_HOST ?? '0.0.0.0');
