import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PatientsService } from './patients.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { QueryPatientDto } from './dto/query-patient.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Rol } from '@prisma/client';
import { Audit } from '@/audit/decorators/audit.decorator';

@ApiTags('Patients')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('patients')
export class PatientsController {
  constructor(private patientsService: PatientsService) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List patients (paginated). OWNER ve todos.' })
  findAll(
    @CurrentClinicaId() clinicaId: string,
    @Query() query: QueryPatientDto,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.patientsService.findAll(clinicaId, query, userRol);
  }

  @Get('owners')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List unique owners from active patients' })
  findOwners(@CurrentClinicaId() clinicaId: string) {
    return this.patientsService.findOwners(clinicaId);
  }

  @Get(':id')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get patient by id' })
  findOne(@Param('id') id: string) {
    return this.patientsService.findOne(id);
  }

  @Post()
  @Audit('CREATE', 'paciente')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Create a patient (auto-creates historial)' })
  create(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: CreatePatientDto,
  ) {
    return this.patientsService.create(clinicaId, dto);
  }

  @Patch(':id')
  @Audit('UPDATE', 'paciente')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update a patient' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePatientDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.patientsService.update(id, dto, clinicaId, userRol);
  }

  @Delete(':id')
  @Audit('DELETE', 'paciente')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Soft-delete a patient' })
  remove(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.patientsService.remove(id, clinicaId, userRol);
  }
}
