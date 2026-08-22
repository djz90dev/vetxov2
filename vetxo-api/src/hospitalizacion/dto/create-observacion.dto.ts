import { IsString, IsOptional, IsDateString, MinLength } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateObservacionDto {
  @ApiProperty({ example: 'Paciente alerta, come bien, herida sin signos de infección' })
  @IsString()
  @MinLength(1)
  descripcion!: string

  @ApiPropertyOptional({ example: 'Dr. Pérez' })
  @IsOptional()
  @IsString()
  administradoPor?: string

  @ApiPropertyOptional({ example: '2026-07-16T14:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  aplicadoEn?: string
}
