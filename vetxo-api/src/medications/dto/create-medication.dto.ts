import { IsString, IsNumber, IsOptional, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateMedicationDto {
  @ApiProperty({ example: 'Amoxicilina' })
  @IsString()
  @MinLength(1)
  nombre!: string;

  @ApiProperty({ example: 'Laboratorios Genfar' })
  @IsString()
  @MinLength(1)
  laboratorio!: string;

  @ApiProperty({ example: 50 })
  @Type(() => Number)
  @IsNumber()
  stock!: number;

  @ApiProperty({ example: 10 })
  @Type(() => Number)
  @IsNumber()
  stockMinimo!: number;

  @ApiProperty({ example: 25.99 })
  @Type(() => Number)
  @IsNumber()
  precio!: number;

  @ApiProperty({ example: 'Caja x 10 tabletas de 500mg' })
  @IsString()
  @MinLength(1)
  presentacion!: string;

  @ApiPropertyOptional({ example: '2027-06-15' })
  @IsOptional()
  @IsString()
  expiracion?: string;

  @ApiPropertyOptional({ example: 'Antibiótico de amplio espectro' })
  @IsOptional()
  @IsString()
  descripcion?: string;
}
