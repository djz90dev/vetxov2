import { IsOptional, IsString, IsObject } from 'class-validator';

export class SetupClinicDto {
  @IsOptional()
  @IsString()
  nombreClinica?: string;

  @IsOptional()
  @IsString()
  direccion?: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  rif?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsObject()
  horario?: Record<string, { inicio: string; fin: string; activo: boolean }>;
}
