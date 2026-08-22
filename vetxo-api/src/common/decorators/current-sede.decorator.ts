import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentSedeId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.headers['x-sede-id'] as string | undefined;
  },
);
