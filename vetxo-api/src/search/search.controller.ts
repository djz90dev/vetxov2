import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentSedeId } from '@/common/decorators/current-sede.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Search')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('search')
export class SearchController {
  constructor(private service: SearchService) {}

  @Get()
  @ApiOperation({ summary: 'Global search across pacientes, medicamentos, usuarios' })
  @ApiQuery({ name: 'q', required: true })
  search(
    @Query('q') q: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.search(q, clinicaId, userRol, sedeId);
  }
}
