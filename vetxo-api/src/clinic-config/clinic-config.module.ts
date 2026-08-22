import { Module } from '@nestjs/common';
import { AuthModule } from '@/auth/auth.module';
import { ClinicConfigController } from './clinic-config.controller';
import { ClinicConfigService } from './clinic-config.service';

@Module({
  imports: [AuthModule],
  controllers: [ClinicConfigController],
  providers: [ClinicConfigService],
  exports: [ClinicConfigService],
})
export class ClinicConfigModule {}
