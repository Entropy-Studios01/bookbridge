import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { redactString } from '../logging/log-redactor';
import { RequestWithId } from '../middleware/request-logging.middleware';

interface ErrorResponseBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  requestId?: string;
  timestamp: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId>();

    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    let message: string | string[] = 'Internal server error';
    let error = 'Internal Server Error';

    if (isHttpException) {
      const exceptionResponse = exception.getResponse();
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        error = exception.name;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resObj = exceptionResponse as Record<string, unknown>;
        if (typeof resObj.message === 'string' || Array.isArray(resObj.message)) {
          message = resObj.message;
        } else {
          message = exception.message;
        }
        error = typeof resObj.error === 'string' ? resObj.error : exception.name;
      }
    } else if (exception instanceof Error) {
      this.logger.error(
        `[${request.requestId ?? 'no-req-id'}] Unhandled exception on ${request.method} ${redactString(request.url)}: ${redactString(exception.message)}`,
        redactString(exception.stack ?? ''),
      );
    } else {
      this.logger.error(
        `[${request.requestId ?? 'no-req-id'}] Unknown non-Error exception on ${request.method} ${redactString(request.url)}`,
      );
    }

    const body: ErrorResponseBody = {
      statusCode,
      error,
      message,
      path: request.url,
      ...(request.requestId ? { requestId: request.requestId } : {}),
      timestamp: new Date().toISOString(),
    };

    response.status(statusCode).json(body);
  }
}
