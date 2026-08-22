import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Rol } from '@prisma/client';
import { Audit } from '@/audit/decorators/audit.decorator';

@ApiTags('Users')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'List users (paginated). OWNER ve todos.' })
  findAll(
    @CurrentClinicaId() clinicaId: string,
    @Query() query: QueryUserDto,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.usersService.findAll(clinicaId, query, userRol);
  }

  @Get(':id')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get user by id' })
  findOne(
    @Param('id') id: string,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.usersService.findOne(id, clinicaId, userRol);
  }

  @Post()
  @Audit('CREATE', 'usuario')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Create a user in current clinic' })
  create(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: CreateUserDto,
  ) {
    return this.usersService.create(clinicaId, dto);
  }

  @Patch(':id')
  @Audit('UPDATE', 'usuario')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Update a user' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentClinicaId() clinicaId: string,
    @CurrentUser('rol') userRol: Rol,
  ) {
    return this.usersService.update(id, dto, clinicaId, userRol);
  }

  @Delete(':id')
  @Audit('DELETE', 'usuario')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Soft-delete a user' })
  remove(
    @Param('id') id: string,
    @CurrentUser('id') currentUserId: string,
  ) {
    return this.usersService.remove(id, currentUserId);
  }
}
