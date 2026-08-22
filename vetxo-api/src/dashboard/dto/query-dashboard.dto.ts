import { IsOptional, IsString, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class QueryDashboardDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  clinicaId?: string;

  @ApiPropertyOptional({ description: 'Fecha local del usuario (YYYY-MM-DD) para calcular "citas hoy"' })
  @IsOptional()
  @IsDateString()
  hoy?: string;
}
