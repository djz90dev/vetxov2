import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import { BookingService } from './booking.service'
import { CreateBookingCitaDto } from './dto/create-booking-cita.dto'
import { Public } from '@/common/decorators/public.decorator'

@ApiTags('Booking Público')
@Controller('public')
export class BookingPublicController {
  constructor(private service: BookingService) {}

  @Public()
  @Get('clinicas/:slug')
  @ApiOperation({ summary: 'Get public clinic info by slug' })
  getClinica(@Param('slug') slug: string) {
    return this.service.getClinicaBySlug(slug)
  }

  @Public()
  @Get('clinicas/:slug/slots')
  @ApiOperation({ summary: 'Get available slots for a date' })
  getSlots(
    @Param('slug') slug: string,
    @Query('fecha') fecha: string,
  ) {
    return this.service.getSlots(slug, fecha)
  }

  @Public()
  @Get('clinicas/:slug/dueno')
  @ApiOperation({ summary: 'Lookup owner by phone number' })
  buscarDueno(
    @Param('slug') slug: string,
    @Query('telefono') telefono: string,
  ) {
    return this.service.buscarDueno(slug, telefono)
  }

  @Public()
  @Post('citas')
  @ApiOperation({ summary: 'Create a booking from public form' })
  crearCita(@Body() dto: CreateBookingCitaDto) {
    return this.service.crearCita(dto)
  }
}
