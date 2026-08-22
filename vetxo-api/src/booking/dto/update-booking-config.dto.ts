import { IsOptional, IsBoolean } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class UpdateBookingConfigDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoConfirmar?: boolean
}
