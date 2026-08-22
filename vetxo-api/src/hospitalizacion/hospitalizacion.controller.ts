import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger'
import { HospitalizacionService } from './hospitalizacion.service'
import { CreateHospitalizacionDto } from './dto/create-hospitalizacion.dto'
import { UpdateHospitalizacionDto } from './dto/update-hospitalizacion.dto'
import { CreateConstanteDto } from './dto/create-constante.dto'
import { CreateMedicamentoKardexDto } from './dto/create-medicamento-kardex.dto'
import { ScheduleMedicacionDto } from './dto/schedule-medicacion.dto'
import { CreateObservacionDto } from './dto/create-observacion.dto'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { RolesGuard } from '@/common/guards/roles.guard'
import { FeatureGuard } from '@/common/guards/feature.guard'
import { Roles } from '@/common/decorators/roles.decorator'
import { Feature } from '@/common/decorators/feature.decorator'
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator'
import { CurrentSedeId } from '@/common/decorators/current-sede.decorator'
import { CurrentUser } from '@/common/decorators/current-user.decorator'
import { Audit } from '@/audit/decorators/audit.decorator'
import { Rol } from '@prisma/client'

@ApiTags('Hospitalización')
@UseGuards(JwtAuthGuard, RolesGuard, FeatureGuard)
@Feature('hospitalizacion')
@ApiBearerAuth()
@Controller('hospitalizaciones')
export class HospitalizacionController {
  constructor(private readonly service: HospitalizacionService) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List hospitalizaciones (paginated)' })
  @ApiQuery({ name: 'estado', required: false })
  @ApiQuery({ name: 'pacienteId', required: false })
  @ApiQuery({ name: 'veterinarioId', required: false })
  @ApiQuery({ name: 'jaula', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'fechaDesde', required: false })
  @ApiQuery({ name: 'fechaHasta', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  findAll(
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
    @CurrentSedeId() sedeId: string,
    @Query('estado') estado?: string,
    @Query('pacienteId') pacienteId?: string,
    @Query('veterinarioId') veterinarioId?: string,
    @Query('jaula') jaula?: string,
    @Query('search') search?: string,
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findAll(clinicaId, {
      estado,
      pacienteId,
      veterinarioId,
      jaula,
      search,
      fechaDesde,
      fechaHasta,
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    }, userRol, sedeId)
  }

  @Get('activas')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List active hospitalizaciones' })
  findActivas(
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.findActivas(clinicaId, userRol, sedeId)
  }

  @Get('jaulas')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get cage/box occupancy report' })
  getOcupacionJaulas(
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.getOcupacionJaulas(clinicaId, userRol, sedeId)
  }

  @Get(':id')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get hospitalizacion by id with kardex' })
  findOne(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.findOne(id, clinicaId, userRol)
  }

  @Post()
  @Audit('CREATE', 'hospitalizacion')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create hospitalizacion (ingreso)' })
  create(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: CreateHospitalizacionDto,
    @CurrentUser('rol') userRol: Rol,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.create(dto, clinicaId, userRol, sedeId)
  }

  @Patch(':id')
  @Audit('UPDATE', 'hospitalizacion')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update hospitalizacion' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateHospitalizacionDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.update(id, dto, clinicaId, userRol)
  }

  @Post(':id/egreso')
  @Audit('UPDATE', 'hospitalizacion')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Discharge patient (egreso)' })
  egreso(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.egreso(id, clinicaId, userRol)
  }

  @Post(':id/constantes')
  @Audit('CREATE', 'kardex_item')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Register vital signs' })
  registrarConstantes(
    @Param('id') id: string,
    @Body() dto: CreateConstanteDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
    @CurrentUser('nombre') userName: string,
  ) {
    return this.service.registrarConstantes(id, dto, clinicaId, userRol, userName)
  }

  @Post(':id/medicamento')
  @Audit('CREATE', 'kardex_item')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Administer medication (single dose)' })
  administrarMedicamento(
    @Param('id') id: string,
    @Body() dto: CreateMedicamentoKardexDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.administrarMedicamento(id, dto, clinicaId, userRol)
  }

  @Post(':id/schedule')
  @Audit('CREATE', 'kardex_item')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Schedule future medication doses' })
  scheduleMedicacion(
    @Param('id') id: string,
    @Body() dto: ScheduleMedicacionDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.scheduleMedicacion(id, dto, clinicaId, userRol)
  }

  @Post(':id/observaciones')
  @Audit('CREATE', 'kardex_item')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Add observation to kardex' })
  agregarObservacion(
    @Param('id') id: string,
    @Body() dto: CreateObservacionDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.agregarObservacion(id, dto, clinicaId, userRol)
  }

  @Patch(':id/kardex/:kardexId')
  @Audit('UPDATE', 'kardex_item')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Mark kardex item as completed/skipped' })
  updateKardexItem(
    @Param('id') id: string,
    @Param('kardexId') kardexId: string,
    @Body() data: { completado?: boolean; skipped?: boolean; observaciones?: string },
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.updateKardexItem(id, kardexId, data, clinicaId, userRol)
  }
}
