import { IsString, IsOptional, IsDateString, IsArray, ArrayMinSize, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { MedicamentoItemDto } from './medicamento-item.dto';

export class CreatePrescripcionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  visitaId?: string;

  @ApiProperty({ example: '2026-07-10T00:00:00.000Z' })
  @IsDateString()
  fecha!: string;

  @ApiProperty({ example: [{ medicamento: 'Amoxicilina', dosis: '500mg', frecuencia: 'Cada 12h', via: 'Oral', duracion: '7 días' }], type: [MedicamentoItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => MedicamentoItemDto)
  medicamentos!: MedicamentoItemDto[];

  @ApiPropertyOptional({ example: 'Tomar con alimentos' })
  @IsOptional()
  @IsString()
  indicaciones?: string;

  @ApiPropertyOptional({ example: 'Dr. Ana Torres' })
  @IsOptional()
  @IsString()
  veterinarioNombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  veterinarioId?: string;

  @ApiPropertyOptional({ example: '30 días' })
  @IsOptional()
  @IsString()
  vigencia?: string;
}
