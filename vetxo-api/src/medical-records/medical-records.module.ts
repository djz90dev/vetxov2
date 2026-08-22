import { Module, forwardRef } from '@nestjs/common';
import { MedicalRecordsController } from './medical-records.controller';
import { MedicalRecordsService } from './medical-records.service';
import { InmunizacionesService } from './inmunizaciones.service';
import { RecordatoriosModule } from '@/recordatorios/recordatorios.module';

@Module({
  imports: [forwardRef(() => RecordatoriosModule)],
  controllers: [MedicalRecordsController],
  providers: [MedicalRecordsService, InmunizacionesService],
  exports: [MedicalRecordsService, InmunizacionesService],
})
export class MedicalRecordsModule {}
