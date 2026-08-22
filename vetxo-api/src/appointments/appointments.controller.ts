import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { QueryAppointmentDto } from './dto/query-appointment.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentSedeId } from '@/common/decorators/current-sede.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Rol } from '@prisma/client';
import { Audit } from '@/audit/decorators/audit.decorator';

@ApiTags('Appointments')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(private appointmentsService: AppointmentsService) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List appointments (paginated). OWNER ve todos.' })
  findAll(
    @CurrentClinicaId() clinicaId: string,
    @Query() query: QueryAppointmentDto,
    @CurrentUser('rol') userRol: Rol,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.appointmentsService.findAll(clinicaId, query, userRol, sedeId);
  }

  @Get(':id')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get appointment by id' })
  findOne(@Param('id') id: string) {
    return this.appointmentsService.findOne(id);
  }

  @Post()
  @Audit('CREATE', 'cita')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create an appointment' })
  create(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: CreateAppointmentDto,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.appointmentsService.create(clinicaId, dto, sedeId);
  }

  @Patch(':id')
  @Audit('UPDATE', 'cita')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update an appointment (status, notes, vet)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAppointmentDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.appointmentsService.update(id, dto, clinicaId, userRol);
  }

  @Delete(':id')
  @Audit('DELETE', 'cita')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Delete an appointment' })
  remove(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.appointmentsService.remove(id, clinicaId, userRol);
  }
}
