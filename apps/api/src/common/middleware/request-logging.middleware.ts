import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { redactString } from '../logging/log-redactor';

export interface RequestWithId extends Request {
  requestId?: string;
}

const VALID_REQUEST_ID = /^[A-Za-z0-9._-]{8,64}$/;

@Injectable()
export class RequestLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: RequestWithId, res: Response, next: NextFunction): void {
    const incomingId = req.headers['x-request-id'];
    const requestId =
      typeof incomingId === 'string' && VALID_REQUEST_ID.test(incomingId.trim())
        ? incomingId.trim()
        : randomUUID();

    req.requestId = requestId;
    res.setHeader('x-request-id', requestId);

    const startedAt = Date.now();
    res.on('finish', () => {
      const durationMs = Date.now() - startedAt;
      const path = redactString(req.originalUrl || req.url);
      const entry = {
        requestId,
        method: req.method,
        path,
        statusCode: res.statusCode,
        durationMs,
        ip: req.ip,
      };

      if (process.env.LOG_FORMAT === 'json') {
        const line = JSON.stringify(entry);
        if (res.statusCode >= 500) {
          this.logger.error(line);
        } else {
          this.logger.log(line);
        }
        return;
      }

      const summary = `[${requestId}] ${req.method} ${path} -> ${res.statusCode} (${durationMs}ms)`;
      if (res.statusCode >= 500) {
        this.logger.error(summary);
      } else {
        this.logger.log(summary);
      }
    });

    next();
  }
}
