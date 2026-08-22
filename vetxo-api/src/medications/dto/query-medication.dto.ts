import { IsOptional, IsString, IsBooleanString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class QueryMedicationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filtrar solo stock bajo (stock < stockMinimo)' })
  @IsOptional()
  @IsBooleanString()
  stockBajo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  activo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  clinicaId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  page?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  limit?: string;
}
