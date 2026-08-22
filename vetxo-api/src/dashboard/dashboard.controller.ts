import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { QueryDashboardDto } from './dto/query-dashboard.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentSedeId } from '@/common/decorators/current-sede.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get('stats')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get dashboard stats for current clinic. OWNER puede usar ?clinicaId=' })
  getStats(
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
    @Query() query: QueryDashboardDto,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.getStats(clinicaId, userRol, query.clinicaId, sedeId, query.hoy);
  }
}
