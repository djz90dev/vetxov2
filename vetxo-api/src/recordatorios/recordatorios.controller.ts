import { Controller, Get, Patch, Param, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RecordatoriosService } from './recordatorios.service';
import { SubscriptionService } from '@/subscription/subscription.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentSedeId } from '@/common/decorators/current-sede.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Recordatorios')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('recordatorios')
export class RecordatoriosController {
  constructor(
    private readonly service: RecordatoriosService,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List reminders for clinic' })
  async listar(
    @CurrentClinicaId() clinicaId: string,
    @CurrentSedeId() sedeId: string,
    @Query('pacienteId') pacienteId?: string,
    @Query('estado') estado?: string,
  ) {
    const canAccess = await this.subscriptionService.checkFeatureAccess(clinicaId, 'recordatorios');
    if (!canAccess) {
      throw new ForbiddenException('Recordatorios no disponibles en tu plan. Actualiza a Pro o superior.');
    }
    return this.service.listar(clinicaId, pacienteId, estado, sedeId);
  }

  @Patch(':id/cumplir')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Mark reminder as completed' })
  async cumplir(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
  ) {
    const canAccess = await this.subscriptionService.checkFeatureAccess(clinicaId, 'recordatorios');
    if (!canAccess) {
      throw new ForbiddenException('Recordatorios no disponibles en tu plan.');
    }
    return this.service.cumplir(id, clinicaId);
  }
}
