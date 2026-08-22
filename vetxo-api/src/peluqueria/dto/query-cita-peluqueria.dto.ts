import { IsOptional, IsString } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class QueryCitaPeluqueriaDto {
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
  @IsString()
  pacienteId?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  estado?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fecha?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  servicioId?: string
}
