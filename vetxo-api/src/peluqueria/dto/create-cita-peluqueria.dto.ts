import { IsString, IsOptional, MinLength } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateCitaPeluqueriaDto {
  @ApiProperty({ example: 'uuid-paciente' })
  @IsString()
  @MinLength(1)
  pacienteId!: string

  @ApiProperty({ example: 'uuid-servicio' })
  @IsString()
  @MinLength(1)
  servicioId!: string

  @ApiProperty({ example: '2026-07-22' })
  @IsString()
  @MinLength(1)
  fecha!: string

  @ApiProperty({ example: '10:30' })
  @IsString()
  @MinLength(1)
  hora!: string

  @ApiPropertyOptional({ example: 'Cortar uñas también' })
  @IsOptional()
  @IsString()
  notas?: string
}
