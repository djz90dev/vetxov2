import { Controller, Get, Post, Patch, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ClinicConfigService } from './clinic-config.service';
import { UpdateClinicConfigDto } from './dto/update-clinic-config.dto';
import { SetupClinicDto } from './dto/setup-clinic.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Clinic Config')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('clinic-config')
export class ClinicConfigController {
  constructor(private readonly service: ClinicConfigService) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get clinic config (auto-creates defaults if none)' })
  findOrCreate(@CurrentClinicaId() clinicaId: string) {
    return this.service.findOrCreate(clinicaId);
  }

  @Post('setup')
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Create clinic + config for first-time setup' })
  setup(
    @CurrentUser('id') userId: string,
    @Body() dto: SetupClinicDto,
  ) {
    return this.service.setup(userId, dto);
  }

  @Get('modulos')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get active + available plugins for this clinic' })
  getModulos(@CurrentClinicaId() clinicaId: string) {
    return this.service.getModulos(clinicaId);
  }

  @Patch()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Update clinic config' })
  update(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: UpdateClinicConfigDto,
  ) {
    return this.service.update(clinicaId, dto);
  }
}
