import { IsString, IsOptional, IsNumber, IsBoolean, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreatePatientDto {
  @ApiProperty({ example: 'Max' })
  @IsString()
  @MinLength(1)
  nombre!: string;

  @ApiProperty({ example: 'perro' })
  @IsString()
  especie!: string;

  @ApiProperty({ example: 'Labrador' })
  @IsString()
  raza!: string;

  @ApiProperty({ example: 'macho' })
  @IsString()
  sexo!: string;

  @ApiPropertyOptional({ example: '15 Mar 2021' })
  @IsOptional()
  @IsString()
  fechaNacimiento?: string;

  @ApiPropertyOptional({ example: 28.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  peso?: number;

  @ApiPropertyOptional({ example: 'Dorado' })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  esterilizado?: boolean;

  @ApiProperty({ example: 'Laura García' })
  @IsString()
  @MinLength(2)
  dueno!: string;

  @ApiPropertyOptional({ example: 'V-12345678' })
  @IsOptional()
  @IsString()
  identificacion?: string;

  @ApiPropertyOptional({ example: '+51 999 888 777' })
  @IsOptional()
  @IsString()
  telefono?: string;

  @ApiPropertyOptional({ example: 'laura@ejemplo.com' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ example: 'Av. Principal 123, Caracas' })
  @IsOptional()
  @IsString()
  direccion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  foto?: string;
}
