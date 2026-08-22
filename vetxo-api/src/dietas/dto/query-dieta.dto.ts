import { IsOptional, IsString, IsBooleanString } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class QueryDietaDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pacienteId?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tipo?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  page?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  limit?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsBooleanString()
  esPlantilla?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsBooleanString()
  incluirInactivos?: string
}
