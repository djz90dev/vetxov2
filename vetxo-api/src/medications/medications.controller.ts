import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MedicationsService } from './medications.service';
import { CreateMedicationDto } from './dto/create-medication.dto';
import { UpdateMedicationDto } from './dto/update-medication.dto';
import { QueryMedicationDto } from './dto/query-medication.dto';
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

@ApiTags('Medications')
@UseGuards(JwtAuthGuard, RolesGuard, FeatureGuard)
@Feature('medicamentos')
@ApiBearerAuth()
@Controller('medications')
export class MedicationsController {
  constructor(private readonly service: MedicationsService) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List medications (paginated). OWNER ve todos.' })
  findAll(
    @CurrentClinicaId() clinicaId: string,
    @Query() query: QueryMedicationDto,
    @CurrentUser('rol') userRol: Rol,
    @CurrentSedeId() sedeId?: string,
  ) {
    return this.service.findAll(clinicaId, query, userRol, sedeId);
  }

  @Get(':id')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get medication by id' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Audit('CREATE', 'medicamento')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create a medication' })
  create(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: CreateMedicationDto,
  ) {
    return this.service.create(clinicaId, dto);
  }

  @Patch(':id')
  @Audit('UPDATE', 'medicamento')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update a medication' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateMedicationDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.update(id, dto, clinicaId, userRol);
  }

  @Delete(':id')
  @Audit('DELETE', 'medicamento')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Delete a medication' })
  remove(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.service.remove(id, clinicaId, userRol);
  }
}
