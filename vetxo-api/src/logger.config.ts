import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

const isProd = process.env.NODE_ENV === 'production';

export const logger = WinstonModule.createLogger({
  level: isProd ? 'info' : 'debug',
  format: isProd
    ? winston.format.json()
    : winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.printf(({ timestamp, level, message, context, ...meta }) => {
          const ctx = context ? `[${context}]` : '';
          const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
          return `${timestamp} ${level.toUpperCase().padEnd(7)} ${ctx} ${message}${metaStr}`;
        }),
      ),
  transports: [new winston.transports.Console()],
});
