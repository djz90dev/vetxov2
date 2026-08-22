import { Controller, Get, Patch, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificacionesService } from './notificaciones.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentSedeId } from '@/common/decorators/current-sede.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Notificaciones')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('notificaciones')
export class NotificacionesController {
  constructor(private readonly service: NotificacionesService) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List in-app notifications' })
  listar(
    @CurrentClinicaId() clinicaId: string,
    @CurrentSedeId() sedeId: string,
    @Query('noLeidas') noLeidas?: string,
  ) {
    return this.service.listar(clinicaId, noLeidas === 'true', sedeId);
  }

  @Get('contar')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Count unread notifications' })
  contar(@CurrentClinicaId() clinicaId: string, @CurrentSedeId() sedeId: string) {
    return this.service.contarNoLeidas(clinicaId, sedeId);
  }

  @Patch(':id/leer')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Mark notification as read' })
  marcarLeida(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
  ) {
    return this.service.marcarLeida(id, clinicaId);
  }

  @Patch('leer-todas')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Mark all notifications as read' })
  marcarTodasLeidas(@CurrentClinicaId() clinicaId: string) {
    return this.service.marcarTodasLeidas(clinicaId);
  }
}
