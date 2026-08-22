import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateHistorialDto {
  @ApiProperty({ description: 'ID del paciente existente sin historial' })
  @IsString()
  @IsNotEmpty()
  pacienteId!: string;
}
