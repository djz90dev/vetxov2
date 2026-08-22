import { SetMetadata } from '@nestjs/common';

export interface AuditMetadata {
  accion: string;
  entidad: string;
}

export const AUDIT_KEY = 'audit_metadata';
export const Audit = (accion: string, entidad: string) =>
  SetMetadata(AUDIT_KEY, { accion, entidad } as AuditMetadata);
