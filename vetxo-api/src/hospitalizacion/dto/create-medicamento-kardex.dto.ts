import { IsString, IsOptional, IsDateString, MinLength, IsBoolean } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'

export class CreateMedicamentoKardexDto {
  @ApiProperty({ example: 'Amoxicilina 50mg' })
  @IsString()
  @MinLength(1)
  descripcion!: string

  @ApiProperty({ example: '50mg' })
  @IsString()
  dosis!: string

  @ApiProperty({ example: 'oral' })
  @IsString()
  via!: string

  @ApiPropertyOptional({ example: 'cada_8_horas' })
  @IsOptional()
  @IsString()
  frecuencia?: string

  @ApiProperty({ example: 'Dr. Pérez' })
  @IsString()
  administradoPor!: string

  @ApiPropertyOptional({ example: '2026-07-16T10:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  aplicadoEn?: string

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  completado?: boolean

  @ApiPropertyOptional({ example: 'Administrar con alimento' })
  @IsOptional()
  @IsString()
  observaciones?: string
}
