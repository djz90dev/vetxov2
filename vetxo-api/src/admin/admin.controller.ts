import { Controller, Get, Param, Patch, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { Roles } from '@/common/decorators/roles.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Rol } from '@prisma/client';
import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class UpdatePlanDto {
  @ApiProperty({ example: 'plan-enterprise' })
  @IsString()
  planId!: string;
}

@ApiTags('Admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.OWNER)
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('clinicas')
  @ApiOperation({ summary: 'List all clinics (OWNER)' })
  listClinicas() {
    return this.adminService.listClinicas();
  }

  @Get('clinicas/:id')
  @ApiOperation({ summary: 'Get clinic details with counts (OWNER)' })
  getClinica(@Param('id') id: string) {
    return this.adminService.getClinica(id);
  }

  @Patch('clinicas/:id/plan')
  @ApiOperation({ summary: 'Force change clinic plan (OWNER)' })
  updateClinicaPlan(@Param('id') id: string, @Body() dto: UpdatePlanDto) {
    return this.adminService.updateClinicaPlan(id, dto.planId);
  }
}
