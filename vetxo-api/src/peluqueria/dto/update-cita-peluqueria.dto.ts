import { IsString, IsOptional, MinLength, IsIn } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { ESTADOS_CITA_PELUQUERIA } from '../peluqueria.constants'

export class UpdateCitaPeluqueriaDto {
  @ApiPropertyOptional({ example: 'confirmada' })
  @IsOptional()
  @IsString()
  @IsIn(ESTADOS_CITA_PELUQUERIA)
  estado?: string

  @ApiPropertyOptional({ example: '2026-07-23' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  fecha?: string

  @ApiPropertyOptional({ example: '11:00' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  hora?: string

  @ApiPropertyOptional({ example: 'Baño medicinal' })
  @IsOptional()
  @IsString()
  notas?: string
}
