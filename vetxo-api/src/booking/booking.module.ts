import { Module } from '@nestjs/common'
import { BookingPublicController } from './booking-public.controller'
import { BookingAdminController } from './booking-admin.controller'
import { BookingService } from './booking.service'

@Module({
  controllers: [BookingPublicController, BookingAdminController],
  providers: [BookingService],
  exports: [BookingService],
})
export class BookingModule {}
