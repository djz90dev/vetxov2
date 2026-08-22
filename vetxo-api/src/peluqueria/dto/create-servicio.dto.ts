import { IsString, IsOptional, IsNumber, IsObject, MinLength } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'

export class CreateServicioPeluqueriaDto {
  @ApiProperty({ example: 'Baño completo' })
  @IsString()
  @MinLength(1)
  nombre!: string

  @ApiPropertyOptional({ example: 'Baño con shampoo hipoalergénico, secado y cepillado' })
  @IsOptional()
  @IsString()
  descripcion?: string

  @ApiPropertyOptional({ example: 45 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  duracionMinutos?: number

  @ApiPropertyOptional({ example: 35 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  precioBase?: number

  @ApiPropertyOptional({ example: { grande: 50, mediano: 40, pequeno: 30 } })
  @IsOptional()
  @IsObject()
  precios?: Record<string, number>
}
