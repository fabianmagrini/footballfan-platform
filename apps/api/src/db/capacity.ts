import { requestStage } from './request-stage.js';
import { Catch, ServiceUnavailableException, type ArgumentsHost } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { ServerResponse } from 'node:http';
import pg from 'pg';
import postgres from 'postgres';

// Only native driver errors are trusted. Neither error messages nor HTTP status
// establish whether earlier work in this request has already committed.
export function classifyCapacity(error: unknown) {
  if (
    !(error instanceof postgres.PostgresError || error instanceof pg.DatabaseError) ||
    error.code !== '53300'
  )
    return;
  const driver = error instanceof postgres.PostgresError ? 'postgres.js' : 'pg';
  // Login timing must be observed independently at the connection boundary.
  return { driver };
}

// Register only on Personal. Leave unrelated errors to Nest's normal handler.
@Catch(postgres.PostgresError, pg.DatabaseError)
export class CapacityFilter extends BaseExceptionFilter {
  override catch(error: unknown, host: ArgumentsHost) {
    if (!classifyCapacity(error)) return super.catch(error, host);
    const response = host.switchToHttp().getResponse<ServerResponse>();
    if (!response.headersSent) response.setHeader('Cache-Control', 'private, no-store');
    const outcome = requestStage() === 'recorded' ? 'recorded' : 'unknown';
    super.catch(
      new ServiceUnavailableException({
        statusCode: 503,
        message: 'Service temporarily unavailable',
        outcome
      }),
      host
    );
  }
}
