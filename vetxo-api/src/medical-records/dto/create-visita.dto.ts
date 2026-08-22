import { IsString, IsOptional, IsDateString, IsEnum, IsNumber, IsBoolean, ValidateNested, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { TipoVisita } from '@prisma/client';

export class VisitaInmunizacionDto {
  @ApiProperty({ example: 'Nobivac DHPPi' })
  @IsString()
  producto!: string;

  @ApiPropertyOptional({ example: '1 ml' })
  @IsOptional()
  @IsString()
  dosis?: string;

  @ApiPropertyOptional({ example: 'LOT-12345' })
  @IsOptional()
  @IsString()
  lote?: string;

  @ApiPropertyOptional({ example: 'MSD Animal Health' })
  @IsOptional()
  @IsString()
  fabricante?: string;

  @ApiPropertyOptional({ example: '2027-07-10T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  proximaDosis?: string;
}

export class CreateVisitaDto {
  @ApiProperty({ example: '2026-07-10T00:00:00.000Z' })
  @IsDateString()
  fecha!: string;

  @ApiProperty({ example: 'revision' })
  @IsString()
  motivo!: string;

  @ApiProperty({ enum: TipoVisita, default: 'OTRO' })
  @IsOptional()
  @IsEnum(TipoVisita)
  tipo?: TipoVisita;

  @ApiPropertyOptional({ example: 'Paciente saludable' })
  @IsOptional()
  @IsString()
  diagnostico?: string;

  @ApiPropertyOptional({ example: 'Mucosas rosadas, T° 38.5' })
  @IsOptional()
  @IsString()
  hallazgos?: string;

  @ApiPropertyOptional({ example: 'Sin complicaciones' })
  @IsOptional()
  @IsString()
  notas?: string;

  @ApiPropertyOptional({ example: 28.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  peso?: number;

  @ApiPropertyOptional({ example: 'Dr. Ana Torres' })
  @IsOptional()
  @IsString()
  veterinarioNombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  veterinarioId?: string;

  @ApiPropertyOptional({ example: 150.00 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  precio?: number;

  @ApiPropertyOptional({ description: 'Datos de vacuna/desparasitación (solo si tipo es VACUNACION o DESPARASITACION)' })
  @IsOptional()
  @ValidateNested()
  @Type(() => VisitaInmunizacionDto)
  inmunizacion?: VisitaInmunizacionDto;
}
