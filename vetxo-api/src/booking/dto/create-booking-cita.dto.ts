import { IsString, IsDateString, IsOptional, IsIn } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateBookingCitaDto {
  @ApiProperty({ example: 'veterinaria-patitas' })
  @IsString()
  slug!: string

  @ApiProperty({ example: '2026-07-20' })
  @IsDateString()
  fecha!: string

  @ApiProperty({ example: '10:00' })
  @IsString()
  hora!: string

  @ApiProperty({ example: '999888777' })
  @IsString()
  telefono!: string

  @ApiProperty({ example: 'Juan Pérez' })
  @IsString()
  dueno!: string

  @ApiProperty({ example: 'Firulais' })
  @IsString()
  pacienteNombre!: string

  @ApiPropertyOptional({ example: 'perro' })
  @IsOptional()
  @IsString()
  @IsIn(['perro', 'gato', 'otro'])
  especie?: string

  @ApiPropertyOptional({ example: 'Golden' })
  @IsOptional()
  @IsString()
  raza?: string

  @ApiProperty({ example: 'Vacunación anual' })
  @IsString()
  motivo!: string
}
