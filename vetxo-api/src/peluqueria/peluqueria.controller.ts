import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { PeluqueriaService } from './peluqueria.service'
import { CreateServicioPeluqueriaDto } from './dto/create-servicio.dto'
import { UpdateServicioPeluqueriaDto } from './dto/update-servicio.dto'
import { QueryServicioPeluqueriaDto } from './dto/query-servicio.dto'
import { CreateCitaPeluqueriaDto } from './dto/create-cita-peluqueria.dto'
import { UpdateCitaPeluqueriaDto } from './dto/update-cita-peluqueria.dto'
import { QueryCitaPeluqueriaDto } from './dto/query-cita-peluqueria.dto'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { RolesGuard } from '@/common/guards/roles.guard'
import { FeatureGuard } from '@/common/guards/feature.guard'
import { Roles } from '@/common/decorators/roles.decorator'
import { Feature } from '@/common/decorators/feature.decorator'
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator'
import { CurrentSedeId } from '@/common/decorators/current-sede.decorator'
import { CurrentUser } from '@/common/decorators/current-user.decorator'
import { Rol } from '@prisma/client'
import { Audit } from '@/audit/decorators/audit.decorator'

@ApiTags('Peluqueria')
@UseGuards(JwtAuthGuard, RolesGuard, FeatureGuard)
@Feature('peluqueria')
@ApiBearerAuth()
@Controller('peluqueria')
export class PeluqueriaController {
  constructor(private readonly service: PeluqueriaService) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List spa/grooming services (paginated)' })
  findAll(
    @CurrentClinicaId() clinicaId: string,
    @Query() query: QueryServicioPeluqueriaDto,
    @CurrentUser('rol') userRol: Rol,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.findAll(clinicaId, query, userRol, sedeId)
  }

  // ── Citas routes MUST be before :id routes to avoid route shadowing ──

  @Get('citas')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List grooming appointments (paginated)' })
  listCitas(
    @CurrentClinicaId() clinicaId: string,
    @Query() query: QueryCitaPeluqueriaDto,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.listCitas(clinicaId, query, sedeId)
  }

  @Get('citas/:id')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get grooming appointment by id' })
  findCita(@Param('id') id: string) {
    return this.service.findCita(id)
  }

  @Post('citas')
  @Audit('CREATE', 'cita_peluqueria')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create a grooming appointment' })
  createCita(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: CreateCitaPeluqueriaDto,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.createCita(clinicaId, dto, sedeId)
  }

  @Patch('citas/:id')
  @Audit('UPDATE', 'cita_peluqueria')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update a grooming appointment' })
  updateCita(
    @Param('id') id: string,
    @Body() dto: UpdateCitaPeluqueriaDto,
  ) {
    return this.service.updateCita(id, dto)
  }

  @Delete('citas/:id')
  @Audit('DELETE', 'cita_peluqueria')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Delete a grooming appointment' })
  removeCita(@Param('id') id: string) {
    return this.service.removeCita(id)
  }

  @Get(':id')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get service by id' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id)
  }

  @Post()
  @Audit('CREATE', 'servicio_peluqueria')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create a spa/grooming service' })
  create(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: CreateServicioPeluqueriaDto,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.create(clinicaId, dto, sedeId)
  }

  @Patch(':id')
  @Audit('UPDATE', 'servicio_peluqueria')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update a service' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateServicioPeluqueriaDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.update(id, dto, clinicaId, userRol)
  }

  @Delete(':id')
  @Audit('DELETE', 'servicio_peluqueria')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Delete a service' })
  remove(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.remove(id, clinicaId, userRol)
  }
}
