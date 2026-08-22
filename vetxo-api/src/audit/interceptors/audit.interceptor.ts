import {
  Injectable, NestInterceptor, ExecutionContext, CallHandler,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, tap } from 'rxjs';
import { AuditService } from '../audit.service';
import { AUDIT_KEY, AuditMetadata } from '../decorators/audit.decorator';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private reflector: Reflector,
    private auditService: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const metadata = this.reflector.getAllAndOverride<AuditMetadata>(AUDIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!metadata) return next.handle();

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const clinicaId = user?.clinicaId;

    if (!clinicaId || !user) return next.handle();

    const p = request.params as Record<string, string>;
    const idKey = ['id', 'pacienteId', 'historialId', 'medicamentoId', 'prescripcionId', 'tratamientoId', 'visitaId'].find((k) => p[k]);
    const entidadId = idKey ? p[idKey] : '';

    return next.handle().pipe(
      tap((response: any) => {
        const nombre = response?.data?.nombre
          || response?.data?.pacienteNombre
          || response?.data?.nombreClinica
          || response?.nombre
          || '';

        this.auditService.log({
          clinicaId,
          usuarioId: user.id || user.sub,
          usuarioNombre: user.nombre || '',
          accion: metadata.accion,
          entidad: metadata.entidad,
          entidadId,
          entidadNombre: typeof nombre === 'string' ? nombre : undefined,
        }).catch(() => {});
      }),
    );
  }
}
