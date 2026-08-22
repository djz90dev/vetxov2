import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MedicalRecordsService } from './medical-records.service';
import { InmunizacionesService } from './inmunizaciones.service';
import { QueryHistorialDto } from './dto/query-historial.dto';
import { CreateHistorialDto } from './dto/create-historial.dto';
import { UpdateHistorialDto } from './dto/update-historial.dto';
import { CreateVisitaDto } from './dto/create-visita.dto';
import { UpdateVisitaDto } from './dto/update-visita.dto';
import { CreateTratamientoDto } from './dto/create-tratamiento.dto';
import { UpdateTratamientoDto } from './dto/update-tratamiento.dto';
import { CreatePrescripcionDto } from './dto/create-prescripcion.dto';
import { UpdatePrescripcionDto } from './dto/update-prescripcion.dto';
import { CreateInmunizacionDto } from './dto/create-inmunizacion.dto';
import { QueryInmunizacionDto } from './dto/query-inmunizacion.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { FeatureGuard } from '@/common/guards/feature.guard';
import { Feature } from '@/common/decorators/feature.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentSedeId } from '@/common/decorators/current-sede.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Rol } from '@prisma/client';
import { Audit } from '@/audit/decorators/audit.decorator';

@ApiTags('Medical Records')
@UseGuards(JwtAuthGuard, RolesGuard, FeatureGuard)
@ApiBearerAuth()
@Controller('medical-records')
export class MedicalRecordsController {
  constructor(
    private readonly service: MedicalRecordsService,
    private readonly inmunizacionesService: InmunizacionesService,
  ) {}

  // ─── Historial ─────────────────────────────────────

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List historiales (paginated). OWNER ve todos.' })
  findAll(
    @CurrentClinicaId() clinicaId: string,
    @Query() query: QueryHistorialDto,
    @CurrentUser('rol') userRol: Rol,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.findAll(clinicaId, query, userRol, sedeId);
  }

  @Post()
  @Audit('CREATE', 'historial')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create historial for an existing patient without one' })
  create(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: CreateHistorialDto,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.create(clinicaId, dto.pacienteId, userRol);
  }

  @Get(':id')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get historial detail with visits, treatments, prescriptions' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update historial metadata' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateHistorialDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.update(id, dto, clinicaId, userRol);
  }

  // ─── Visitas ───────────────────────────────────────

  @Get(':historialId/visits')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List visits for a historial' })
  findVisitas(
    @Param('historialId') historialId: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.findVisitas(historialId, clinicaId, userRol);
  }

  @Post(':historialId/visits')
  @Audit('CREATE', 'visita')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create a visit' })
  createVisita(
    @Param('historialId') historialId: string,
    @Body() dto: CreateVisitaDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.createVisita(historialId, dto, clinicaId, userRol);
  }

  @Patch(':historialId/visits/:id')
  @Audit('UPDATE', 'visita')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update a visit' })
  updateVisita(
    @Param('historialId') historialId: string,
    @Param('id') id: string,
    @Body() dto: UpdateVisitaDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.updateVisita(historialId, id, dto, clinicaId, userRol);
  }

  @Delete(':historialId/visits/:id')
  @Audit('DELETE', 'visita')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Delete a visit' })
  removeVisita(
    @Param('historialId') historialId: string,
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.removeVisita(historialId, id, clinicaId, userRol);
  }

  // ─── Tratamientos ──────────────────────────────────

  @Get(':historialId/treatments')
  @Feature('tratamientos')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List treatments for a historial' })
  findTratamientos(
    @Param('historialId') historialId: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
    @Query('visitaId') visitaId?: string,
  ) {
    return this.service.findTratamientos(historialId, clinicaId, userRol, visitaId);
  }

  @Post(':historialId/treatments')
  @Feature('tratamientos')
  @Audit('CREATE', 'tratamiento')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create a treatment' })
  createTratamiento(
    @Param('historialId') historialId: string,
    @Body() dto: CreateTratamientoDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.createTratamiento(historialId, dto, clinicaId, userRol);
  }

  @Patch(':historialId/treatments/:id')
  @Feature('tratamientos')
  @Audit('UPDATE', 'tratamiento')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update a treatment' })
  updateTratamiento(
    @Param('historialId') historialId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTratamientoDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.updateTratamiento(historialId, id, dto, clinicaId, userRol);
  }

  @Delete(':historialId/treatments/:id')
  @Feature('tratamientos')
  @Audit('DELETE', 'tratamiento')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Delete a treatment' })
  removeTratamiento(
    @Param('historialId') historialId: string,
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.removeTratamiento(historialId, id, clinicaId, userRol);
  }

  // ─── Prescripciones ────────────────────────────────

  @Get(':historialId/prescriptions')
  @Feature('prescripciones')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List prescriptions for a historial' })
  findPrescripciones(
    @Param('historialId') historialId: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
    @Query('visitaId') visitaId?: string,
  ) {
    return this.service.findPrescripciones(historialId, clinicaId, userRol, visitaId);
  }

  @Get(':historialId/prescriptions/:id')
  @Feature('prescripciones')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get prescription detail (for print)' })
  findPrescripcion(
    @Param('historialId') historialId: string,
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.findPrescripcion(historialId, id, clinicaId, userRol);
  }

  @Post(':historialId/prescriptions')
  @Feature('prescripciones')
  @Audit('CREATE', 'prescripcion')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create a prescription' })
  createPrescripcion(
    @Param('historialId') historialId: string,
    @Body() dto: CreatePrescripcionDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.createPrescripcion(historialId, dto, clinicaId, userRol);
  }

  @Patch(':historialId/prescriptions/:id')
  @Feature('prescripciones')
  @Audit('UPDATE', 'prescripcion')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update a prescription' })
  updatePrescripcion(
    @Param('historialId') historialId: string,
    @Param('id') id: string,
    @Body() dto: UpdatePrescripcionDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.updatePrescripcion(historialId, id, dto, clinicaId, userRol);
  }

  @Delete(':historialId/prescriptions/:id')
  @Feature('prescripciones')
  @Audit('DELETE', 'prescripcion')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Delete a prescription' })
  removePrescripcion(
    @Param('historialId') historialId: string,
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.removePrescripcion(historialId, id, clinicaId, userRol);
  }

  // ─── Inmunizaciones ─────────────────────────────────

  @Get(':historialId/inmunizaciones')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List inmunizaciones for a historial' })
  findInmunizaciones(
    @Param('historialId') historialId: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.inmunizacionesService.findByHistorial(historialId);
  }

  @Get('inmunizaciones/proximas')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Próximas inmunizaciones a vencer' })
  proximasInmunizaciones(
    @CurrentClinicaId() clinicaId: string,
    @Query() query: QueryInmunizacionDto,
  ) {
    return this.inmunizacionesService.findAll(clinicaId, { ...query, proximas: query.proximas ?? 30 });
  }

  @Post(':historialId/inmunizaciones')
  @Audit('CREATE', 'inmunizacion')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create inmunización (standalone, sin visita asociada)' })
  createInmunizacion(
    @Param('historialId') historialId: string,
    @Body() dto: CreateInmunizacionDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.inmunizacionesService.create(dto, clinicaId, '', historialId);
  }

  @Delete('inmunizaciones/:id')
  @Audit('DELETE', 'inmunizacion')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Delete an inmunización' })
  removeInmunizacion(
    @Param('id') id: string,
  ) {
    return this.inmunizacionesService.remove(id);
  }
}
