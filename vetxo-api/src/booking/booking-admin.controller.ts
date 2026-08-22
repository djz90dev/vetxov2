import { Controller, Get, Patch, Post, Body, UseGuards } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { BookingService } from './booking.service'
import { UpdateBookingConfigDto } from './dto/update-booking-config.dto'
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard'
import { RolesGuard } from '@/common/guards/roles.guard'
import { Roles } from '@/common/decorators/roles.decorator'
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator'
import { Rol } from '@prisma/client'

@ApiTags('Booking Admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('booking-admin')
export class BookingAdminController {
  constructor(private service: BookingService) {}

  @Get('config')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Get booking config + link' })
  async getConfig(@CurrentClinicaId() clinicaId: string) {
    const slug = await this.service.ensureSlug(clinicaId)
    return this.service.getConfig(slug)
  }

  @Patch('config')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Update booking config' })
  updateConfig(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: UpdateBookingConfigDto,
  ) {
    return this.service.updateConfig(clinicaId, dto)
  }

  @Post('regenerar-slug')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Regenerate public slug' })
  regenerarSlug(@CurrentClinicaId() clinicaId: string) {
    return this.service.regenerarSlug(clinicaId)
  }
}
