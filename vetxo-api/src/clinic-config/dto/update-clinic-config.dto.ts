import { IsString, IsOptional, IsObject, IsArray, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateClinicConfigDto {
  @ApiPropertyOptional({ example: 'Vetxo Centro Veterinario' })
  @IsOptional()
  @IsString()
  nombreClinica?: string;

  @ApiPropertyOptional({ example: 'Av. Siempre Viva 742, Caracas' })
  @IsOptional()
  @IsString()
  direccion?: string;

  @ApiPropertyOptional({ example: '+51 999 888 777' })
  @IsOptional()
  @IsString()
  telefono?: string;

  @ApiPropertyOptional({ example: 'contacto@vetxo.com' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ example: 'J-123456789' })
  @IsOptional()
  @IsString()
  rif?: string;

  @ApiPropertyOptional({ example: 'https://vetxo.com' })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ example: '/uploads/logos/123.png' })
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiPropertyOptional({ example: { lunes: { inicio: '09:00', fin: '18:00', activo: true } } })
  @IsOptional()
  @IsObject()
  horario?: Record<string, { inicio: string; fin: string; activo: boolean } | string>;

  @ApiPropertyOptional({ example: { email: true, sms: false } })
  @IsOptional()
  @IsObject()
  notificaciones?: Record<string, boolean>;

  @ApiPropertyOptional({ example: 'light' })
  @IsOptional()
  @IsString()
  tema?: string;

  @ApiPropertyOptional({ example: ['herramientas', 'dietas'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  pluginsActivos?: string[];

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(90)
  promedioTiempoPorPaciente?: number;

  @ApiPropertyOptional({ example: { cita_recordatorio: { activo: true, plantilla: 'Hola {dueno}...' } } })
  @IsOptional()
  @IsObject()
  recordatoriosWhatsapp?: Record<string, { activo: boolean; plantilla: string }>;
}
