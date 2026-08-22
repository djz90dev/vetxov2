import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { logger } from '../../logger.config';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    const url = request.url;
    const user = request.user?.email ?? 'anonymous';
    const now = Date.now();

    return next.handle().pipe(
      tap(() => {
        const response = context.switchToHttp().getResponse();
        const duration = Date.now() - now;
        logger.log('HTTP Request', {
          method,
          url,
          statusCode: response.statusCode,
          duration: `${duration}ms`,
          user,
        });
      }),
      catchError((error) => {
        const duration = Date.now() - now;
        const status = error.status ?? 500;
        logger.error('HTTP Error', {
          method,
          url,
          statusCode: status,
          duration: `${duration}ms`,
          message: error.message,
          stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined,
          user,
        });
        throw error;
      }),
    );
  }
}
