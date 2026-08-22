import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { PlansModule } from './plans/plans.module';
import { SubscriptionModule } from './subscription/subscription.module';
import { AdminModule } from './admin/admin.module';
import { UsersModule } from './users/users.module';
import { PatientsModule } from './patients/patients.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { MedicalRecordsModule } from './medical-records/medical-records.module';
import { MedicationsModule } from './medications/medications.module';
import { ClinicConfigModule } from './clinic-config/clinic-config.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { RecordatoriosModule } from './recordatorios/recordatorios.module';
import { NotificacionesModule } from './notificaciones/notificaciones.module';
import { UploadModule } from './upload/upload.module';
import { AuditModule } from './audit/audit.module';
import { SearchModule } from './search/search.module';
import { DietasModule } from './dietas/dietas.module';
import { PeluqueriaModule } from './peluqueria/peluqueria.module';
import { HospitalizacionModule } from './hospitalizacion/hospitalizacion.module';
import { BookingModule } from './booking/booking.module';
import { MailModule } from './mail/mail.module';
import { SedeModule } from './sedes/sede.module';
import { StockModule } from './stock/stock.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    PlansModule,
    SubscriptionModule,
    AdminModule,
    UsersModule,
    PatientsModule,
    AppointmentsModule,
    MedicalRecordsModule,
    MedicationsModule,
    ClinicConfigModule,
    DashboardModule,
    RecordatoriosModule,
    NotificacionesModule,
    UploadModule,
    AuditModule,
    SearchModule,
    DietasModule,
    PeluqueriaModule,
    HospitalizacionModule,
    BookingModule,
    MailModule,
    SedeModule,
    StockModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
