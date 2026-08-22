import { Module } from '@nestjs/common';
import { SedeService } from './sede.service';
import { SedeController } from './sede.controller';
import { PrismaModule } from '@/prisma/prisma.module';
import { StockModule } from '@/stock/stock.module';

@Module({
  imports: [PrismaModule, StockModule],
  controllers: [SedeController],
  providers: [SedeService],
  exports: [SedeService],
})
export class SedeModule {}
