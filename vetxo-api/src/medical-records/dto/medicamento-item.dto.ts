import { IsString, MinLength } from 'class-validator'
import { ApiProperty } from '@nestjs/swagger'

export class MedicamentoItemDto {
  @ApiProperty({ example: 'Amoxicilina' })
  @IsString()
  @MinLength(1)
  medicamento!: string

  @ApiProperty({ example: '500mg' })
  @IsString()
  @MinLength(1)
  dosis!: string

  @ApiProperty({ example: 'Cada 12h' })
  @IsString()
  @MinLength(1)
  frecuencia!: string

  @ApiProperty({ example: 'Oral' })
  @IsString()
  @MinLength(1)
  via!: string

  @ApiProperty({ example: '7 días' })
  @IsString()
  @MinLength(1)
  duracion!: string
}
