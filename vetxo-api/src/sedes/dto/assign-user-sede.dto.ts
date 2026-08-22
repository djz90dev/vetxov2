import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AssignUserSedeDto {
  @ApiProperty({ description: 'ID del usuario' })
  @IsString()
  usuarioId!: string;

  @ApiPropertyOptional({ description: 'Rol override para esta sede (opcional)' })
  @IsString()
  @IsOptional()
  rol?: string;
}
