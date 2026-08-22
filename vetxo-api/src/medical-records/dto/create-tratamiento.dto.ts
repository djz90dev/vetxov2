import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTratamientoDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  visitaId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  medicamentoId?: string;

  @ApiProperty({ example: 'Amoxicilina' })
  @IsString()
  medicamentoNombre!: string;

  @ApiProperty({ example: '500mg' })
  @IsString()
  dosis!: string;

  @ApiProperty({ example: 'Cada 12 horas' })
  @IsString()
  frecuencia!: string;

  @ApiProperty({ example: '7 días' })
  @IsString()
  duracion!: string;

  @ApiPropertyOptional({ example: 'Oral' })
  @IsOptional()
  @IsString()
  via?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notas?: string;

  @ApiProperty({ example: '2026-07-10' })
  @IsString()
  inicio!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fin?: string;

  @ApiPropertyOptional({ example: 'activo' })
  @IsOptional()
  @IsString()
  estado?: string;
}
