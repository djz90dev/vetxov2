import { IsString, IsOptional, IsDateString, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TipoInmunizacion } from '@prisma/client';

export class CreateInmunizacionDto {
  @ApiProperty({ enum: TipoInmunizacion })
  @IsEnum(TipoInmunizacion)
  tipo!: TipoInmunizacion;

  @ApiProperty({ example: 'Nobivac DHPPi' })
  @IsString()
  producto!: string;

  @ApiPropertyOptional({ example: '1 ml' })
  @IsOptional()
  @IsString()
  dosis?: string;

  @ApiPropertyOptional({ example: 'LOT-12345' })
  @IsOptional()
  @IsString()
  lote?: string;

  @ApiPropertyOptional({ example: 'MSD Animal Health' })
  @IsOptional()
  @IsString()
  fabricante?: string;

  @ApiPropertyOptional({ example: 'Dr. Ana Torres' })
  @IsOptional()
  @IsString()
  veterinarioNombre?: string;

  @ApiPropertyOptional({ example: '2027-07-10T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  proximaDosis?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notas?: string;
}