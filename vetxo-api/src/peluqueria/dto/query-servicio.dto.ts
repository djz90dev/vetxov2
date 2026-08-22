import { IsOptional, IsString } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class QueryServicioPeluqueriaDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  page?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  limit?: string

  @ApiPropertyOptional({ description: 'Filter by active status: "true" or "false"' })
  @IsOptional()
  @IsString()
  activo?: string
}
