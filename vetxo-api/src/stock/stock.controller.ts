import {
  Controller, Get, Post, Body, Query, Param, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentClinicaId } from '@/common/decorators/current-clinica.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Rol } from '@prisma/client';
import { StockService } from './stock.service';
import { TransferStockDto } from './dto/transfer-stock.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { QueryStockDto } from './dto/query-stock.dto';

@ApiTags('Stock')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Controller('stock')
export class StockController {
  constructor(private readonly service: StockService) {}

  @Get('sede/:sedeId')
  @Roles(Rol.ADMIN, Rol.OWNER, Rol.VETERINARIO)
  @ApiOperation({ summary: 'Stock de una sede específica' })
  getStockBySede(
    @CurrentClinicaId() clinicaId: string,
    @Param('sedeId') sedeId: string,
    @Query() query: QueryStockDto,
  ) {
    return this.service.getStockBySede(clinicaId, sedeId, query);
  }

  @Get('consolidado')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Stock consolidado de todas las sedes' })
  getStockConsolidado(@CurrentClinicaId() clinicaId: string) {
    return this.service.getStockConsolidado(clinicaId);
  }

  @Get('movimientos')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Historial de movimientos de stock' })
  getMovimientos(
    @CurrentClinicaId() clinicaId: string,
    @Query('medicamentoId') medicamentoId?: string,
    @Query('sedeId') sedeId?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.getMovimientos(clinicaId, {
      medicamentoId,
      sedeId,
      desde,
      hasta,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post('transferir')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Transferir stock entre sedes' })
  transferir(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: TransferStockDto,
    @CurrentUser('id') usuarioId: string,
  ) {
    return this.service.transferir(clinicaId, dto, usuarioId);
  }

  @Post('ajustar')
  @Roles(Rol.ADMIN, Rol.OWNER)
  @ApiOperation({ summary: 'Ajustar stock manualmente en una sede' })
  ajustarStock(
    @CurrentClinicaId() clinicaId: string,
    @Body() dto: AdjustStockDto,
    @CurrentUser('id') usuarioId: string,
  ) {
    return this.service.ajustarStock(clinicaId, dto, usuarioId);
  }

  @Post('init-sede/:sedeId')
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Inicializar stock de una sede nueva (0 para todos los medicamentos)' })
  initStockForNewSede(
    @CurrentClinicaId() clinicaId: string,
    @Param('sedeId') sedeId: string,
  ) {
    return this.service.initStockForNewSede(clinicaId, sedeId);
  }
}
