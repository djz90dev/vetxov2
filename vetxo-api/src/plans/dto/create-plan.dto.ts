import { IsString, IsOptional, IsInt, IsNumber, IsBoolean, IsObject, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePlanDto {
  @ApiProperty({ example: 'Pro' })
  @IsString()
  nombre!: string;

  @ApiPropertyOptional({ example: 'Para clínicas en crecimiento' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxPacientes?: number;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxUsuarios?: number;

  @ApiPropertyOptional({ example: 500 })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxStorageMb?: number;

  @ApiProperty({ example: { pacientes: true, citas: true } })
  @IsObject()
  features!: Record<string, boolean>;

  @ApiProperty({ example: 29 })
  @IsNumber()
  @Min(0)
  precioMensual!: number;

  @ApiProperty({ example: 290 })
  @IsNumber()
  @Min(0)
  precioAnual!: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
