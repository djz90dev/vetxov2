import { IsOptional, IsEnum, IsString, IsNumber, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { TipoInmunizacion } from '@prisma/client';

export class QueryInmunizacionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pacienteId?: string;

  @ApiPropertyOptional({ enum: TipoInmunizacion })
  @IsOptional()
  @IsEnum(TipoInmunizacion)
  tipo?: TipoInmunizacion;

  @ApiPropertyOptional({ description: 'Filtrar próximas a vencer (en días, default 30)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(365)
  proximas?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}