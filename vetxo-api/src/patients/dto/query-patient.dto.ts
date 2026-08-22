import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@/common/dto/pagination.dto';

export class QueryPatientDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Search by name or owner' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  especie?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  activo?: string;

  @ApiPropertyOptional({ description: 'Filter by clinic (OWNER only)' })
  @IsOptional()
  @IsString()
  clinicaId?: string;
}
