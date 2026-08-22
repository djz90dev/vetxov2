import { IsNumber, IsOptional, IsDateString, Min, Max, IsString } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'

export class CreateConstanteDto {
  @ApiProperty({ example: 38.5 })
  @Type(() => Number)
  @IsNumber()
  @Min(35)
  @Max(43)
  temperatura!: number

  @ApiProperty({ example: 120 })
  @Type(() => Number)
  @IsNumber()
  @Min(40)
  @Max(250)
  frecuenciaCardiaca!: number

  @ApiProperty({ example: 30 })
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  @Max(80)
  frecuenciaRespiratoria!: number

  @ApiPropertyOptional({ example: 18.5 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  peso?: number

  @ApiPropertyOptional({ example: 98 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  saturacionO2?: number

  @ApiPropertyOptional({ example: 'Paciente tranquilo, mucosas rosadas' })
  @IsOptional()
  @IsString()
  observaciones?: string

  @ApiPropertyOptional({ example: '2026-07-16T08:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  aplicadoEn?: string
}
