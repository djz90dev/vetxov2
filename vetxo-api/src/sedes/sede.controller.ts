import {
  Controller, Get, Post, Patch, Delete, Body, Param, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { Rol } from '@prisma/client';
import { SedeService } from './sede.service';
import { CreateSedeDto } from './dto/create-sede.dto';
import { UpdateSedeDto } from './dto/update-sede.dto';
import { AssignUserSedeDto } from './dto/assign-user-sede.dto';

@ApiTags('Sedes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('sedes')
export class SedeController {
  constructor(private readonly service: SedeService) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Listar sedes de la clínica' })
  findAll(@CurrentClinicaId() clinicaId: string) {
    return this.service.findAll(clinicaId);
  }

  @Get(':id')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Obtener sede por ID' })
  findOne(@Param('id') id: string, @CurrentClinicaId() clinicaId: string) {
    return this.service.findOne(id, clinicaId);
  }

  @Post()
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Crear nueva sede' })
  create(@CurrentClinicaId() clinicaId: string, @Body() dto: CreateSedeDto) {
    return this.service.create(clinicaId, dto);
  }

  @Patch(':id')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Actualizar sede' })
  update(@Param('id') id: string, @CurrentClinicaId() clinicaId: string, @Body() dto: UpdateSedeDto) {
    return this.service.update(id, clinicaId, dto);
  }

  @Delete(':id')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Desactivar sede' })
  remove(@Param('id') id: string, @CurrentClinicaId() clinicaId: string) {
    return this.service.remove(id, clinicaId);
  }

  @Post(':id/usuarios')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Asignar usuario a sede' })
  assignUser(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: AssignUserSedeDto,
  ) {
    return this.service.assignUser(id, clinicaId, dto);
  }

  @Delete(':id/usuarios/:usuarioId')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Remover usuario de sede' })
  removeUser(
    @Param('id') id: string,
    @Param('usuarioId') usuarioId: string,
    @CurrentClinicaId() clinicaId: string,
  ) {
    return this.service.removeUser(id, clinicaId, usuarioId);
  }

  @Get('usuario/:usuarioId')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Obtener sedes de un usuario' })
  getUserSedes(@Param('usuarioId') usuarioId: string) {
    return this.service.getUserSedes(usuarioId);
  }
}
