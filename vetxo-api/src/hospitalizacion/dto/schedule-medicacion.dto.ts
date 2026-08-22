import { IsString, IsNumber, IsDateString, Min, MinLength, IsOptional } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'

export class ScheduleMedicacionDto {
  @ApiProperty({ example: 'Amoxicilina' })
  @IsString()
  @MinLength(1)
  medicamentoNombre!: string

  @ApiProperty({ example: '50mg' })
  @IsString()
  dosis!: string

  @ApiProperty({ example: 'oral' })
  @IsString()
  via!: string

  @ApiProperty({ example: 'cada_8_horas' })
  @IsString()
  frecuencia!: string

  @ApiProperty({ example: '2026-07-16T10:00:00.000Z' })
  @IsDateString()
  inicio!: string

  @ApiProperty({ example: 7 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  duracionDias!: number

  @ApiPropertyOptional({ example: 'Dr. Pérez' })
  @IsOptional()
  @IsString()
  administradoPor?: string
}
