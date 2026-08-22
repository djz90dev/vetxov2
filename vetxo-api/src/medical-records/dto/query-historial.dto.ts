import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@/common/dto/pagination.dto';

export class QueryHistorialDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter by clinic (OWNER only)' })
  @IsOptional()
  @IsString()
  clinicaId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pacienteId?: string;
}
