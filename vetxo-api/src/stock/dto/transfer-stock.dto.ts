import { IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TransferStockDto {
  @ApiProperty({ description: 'ID del medicamento' })
  @IsString()
  medicamentoId!: string;

  @ApiProperty({ description: 'ID de la sede origen' })
  @IsString()
  sedeOrigenId!: string;

  @ApiProperty({ description: 'ID de la sede destino' })
  @IsString()
  sedeDestinoId!: string;

  @ApiProperty({ description: 'Cantidad a transferir', minimum: 1 })
  @IsNumber()
  @Min(1)
  cantidad!: number;

  @ApiPropertyOptional({ description: 'Motivo de la transferencia' })
  @IsString()
  @IsOptional()
  motivo?: string;
}
