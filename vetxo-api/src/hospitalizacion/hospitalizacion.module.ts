import { Module } from '@nestjs/common'
import { HospitalizacionController } from './hospitalizacion.controller'
import { HospitalizacionService } from './hospitalizacion.service'
import { NotificacionesModule } from '@/notificaciones/notificaciones.module'

@Module({
  imports: [NotificacionesModule],
  controllers: [HospitalizacionController],
  providers: [HospitalizacionService],
  exports: [HospitalizacionService],
})
export class HospitalizacionModule {}
