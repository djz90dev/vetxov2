import { IsString, IsOptional, IsDateString, MinLength, IsUUID } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateHospitalizacionDto {
  @ApiProperty({ example: 'uuid-paciente' })
  @IsUUID()
  @IsString()
  pacienteId!: string

  @ApiProperty({ example: '2026-07-15T10:00:00.000Z' })
  @IsDateString()
  ingreso!: string

  @ApiProperty({ example: 'Fractura de fémur derecho - cirugía' })
  @IsString()
  @MinLength(1)
  motivo!: string

  @ApiPropertyOptional({ example: 'Fractura cerrada de fémur derecho' })
  @IsOptional()
  @IsString()
  diagnostico?: string

  @ApiPropertyOptional({ example: 'Jaula 3-A' })
  @IsOptional()
  @IsString()
  jaula?: string

  @ApiPropertyOptional({ example: 'Paciente estable, prequirúrgico' })
  @IsOptional()
  @IsString()
  notas?: string

  @ApiPropertyOptional({ example: 'uuid-veterinario' })
  @IsOptional()
  @IsUUID()
  veterinarioId?: string
}
