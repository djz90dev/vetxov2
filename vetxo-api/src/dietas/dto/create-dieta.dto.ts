import { IsString, IsOptional, IsNumber, IsBoolean, IsDateString, MinLength } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'

export class CreateDietaDto {
  @ApiProperty({ example: 'Dieta Renal para Max' })
  @IsString()
  @MinLength(1)
  nombre!: string

  @ApiProperty({ example: 'renal' })
  @IsString()
  @MinLength(1)
  tipo!: string

  @ApiPropertyOptional({ example: 'uuid-paciente' })
  @IsOptional()
  @IsString()
  pacienteId?: string

  @ApiPropertyOptional({ example: 28.5 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  pesoActual?: number

  @ApiPropertyOptional({ example: 25.0 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  pesoIdeal?: number

  @ApiPropertyOptional({ example: 850 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  caloriasDiarias?: number

  @ApiPropertyOptional({ example: 45 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  proteinasG?: number

  @ApiPropertyOptional({ example: 30 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  grasasG?: number

  @ApiPropertyOptional({ example: 100 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  carbohidratosG?: number

  @ApiPropertyOptional({ example: '3-4 raciones al día' })
  @IsOptional()
  @IsString()
  frecuencia?: string

  @ApiPropertyOptional({ example: 'Royal Canin Veterinary Diet Renal' })
  @IsOptional()
  @IsString()
  alimentoRecomendado?: string

  @ApiPropertyOptional({ example: 'Aumentar gradualmente la proteína si tolera' })
  @IsOptional()
  @IsString()
  notas?: string

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  esPlantilla?: boolean

  @ApiPropertyOptional({ example: '2026-08-10T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  fechaProximaEvaluacion?: string
}
