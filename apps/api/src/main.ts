import { observe } from './telemetry.js';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { loadRuntimeConfig } from '@footballfan/config';
import { AppModule } from './app.module.js';

const config = loadRuntimeConfig(process.env);
const app = await NestFactory.create(AppModule, {
  cors: { origin: config.WEB_ORIGIN, credentials: true }
});
app.use(observe);
app.enableShutdownHooks();
await app.listen(config.API_PORT, '0.0.0.0');
