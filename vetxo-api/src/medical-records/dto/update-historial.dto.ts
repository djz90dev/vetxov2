import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateHistorialDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pacienteNombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  especie?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  raza?: string;
}
