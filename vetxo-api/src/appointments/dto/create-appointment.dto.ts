import { IsString, IsOptional, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAppointmentDto {
  @ApiProperty()
  @IsString()
  pacienteId!: string;

  @ApiProperty({ example: 'Max' })
  @IsString()
  pacienteNombre!: string;

  @ApiProperty({ example: 'Laura García' })
  @IsString()
  dueno!: string;

  @ApiProperty({ example: '2026-07-05T00:00:00.000Z' })
  @IsDateString()
  fecha!: string;

  @ApiProperty({ example: '09:00' })
  @IsString()
  hora!: string;

  @ApiProperty({ example: 'revision' })
  @IsString()
  motivo!: string;

  @ApiPropertyOptional({ example: 'pendiente' })
  @IsOptional()
  @IsString()
  estado?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notas?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  veterinarioId?: string;
}
