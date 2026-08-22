import { IsString, IsNumber, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AdjustStockDto {
  @ApiProperty({ description: 'ID del medicamento' })
  @IsString()
  medicamentoId!: string;

  @ApiProperty({ description: 'ID de la sede' })
  @IsString()
  sedeId!: string;

  @ApiProperty({ description: 'Nueva cantidad (reemplaza la actual)' })
  @IsNumber()
  @IsOptional()
  cantidad?: number;

  @ApiPropertyOptional({ description: 'Stock mínimo para esta sede' })
  @IsNumber()
  @IsOptional()
  stockMinimo?: number;

  @ApiPropertyOptional({ description: 'Motivo del ajuste' })
  @IsString()
  @IsOptional()
  motivo?: string;
}
