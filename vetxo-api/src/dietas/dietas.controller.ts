import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { DietasService } from './dietas.service'
import { CreateDietaDto } from './dto/create-dieta.dto'
import { UpdateDietaDto } from './dto/update-dieta.dto'
import { QueryDietaDto } from './dto/query-dieta.dto'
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

@ApiTags('Dietas')
@UseGuards(JwtAuthGuard, RolesGuard, FeatureGuard)
@Feature('dietas')
@ApiBearerAuth()
@Controller('dietas')
export class DietasController {
  constructor(private readonly service: DietasService) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List nutritional diets (paginated)' })
  findAll(
    @CurrentClinicaId() clinicaId: string,
    @Query() query: QueryDietaDto,
    @CurrentUser('rol') userRol: Rol,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.findAll(clinicaId, query, userRol, sedeId)
  }

  @Get(':id')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get diet by id' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id)
  }

  @Post()
  @Audit('CREATE', 'dieta')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create a nutritional diet' })
  create(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: CreateDietaDto,
    @CurrentSedeId() sedeId: string,
  ) {
    return this.service.create(clinicaId, dto, sedeId)
  }

  @Patch(':id')
  @Audit('UPDATE', 'dieta')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update a diet' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDietaDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.update(id, dto, clinicaId, userRol)
  }

  @Delete(':id')
  @Audit('DELETE', 'dieta')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Delete a diet' })
  remove(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.remove(id, clinicaId, userRol)
  }
}
