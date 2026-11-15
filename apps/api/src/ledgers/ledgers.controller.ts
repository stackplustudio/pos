import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { LedgersService } from './ledgers.service';
import {
  RecordCustomerKasbonDto,
  PayCustomerKasbonDto,
  RecordSupplierPayableDto,
  PaySupplierPayableDto,
} from './dto/ledgers.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('ledgers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LedgersController {
  constructor(private readonly ledgersService: LedgersService) {}

  // ===== KASBON PELANGGAN (PIUTANG) =====

  @Get('customers')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  getCustomerReceivables(@Request() req: any) {
    return this.ledgersService.getCustomerReceivables(req.user.tenantId);
  }

  @Post('customers/kasbon')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  recordKasbon(@Request() req: any, @Body() dto: RecordCustomerKasbonDto) {
    return this.ledgersService.recordKasbon(req.user.tenantId, dto);
  }

  @Post('customers/payment')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  payKasbon(@Request() req: any, @Body() dto: PayCustomerKasbonDto) {
    return this.ledgersService.payKasbon(
      req.user.tenantId,
      req.user.userId,
      dto,
    );
  }

  /**
   * Menghapus catatan kasbon — OWNER & MANAGER only (FR-211 Skenario 5)
   * KASIR dilarang keras -> HTTP 403 Forbidden
   */
  @Delete('customers/:id')
  @Roles(Role.OWNER, Role.MANAGER)
  removeCustomerLedger(@Request() req: any, @Param('id') id: string) {
    return this.ledgersService.removeCustomerLedger(req.user.tenantId, id);
  }

  // ===== HUTANG SUPPLIER =====

  @Get('suppliers')
  @Roles(Role.OWNER, Role.MANAGER)
  getSupplierPayables(@Request() req: any) {
    return this.ledgersService.getSupplierPayables(req.user.tenantId);
  }

  @Post('suppliers/payable')
  @Roles(Role.OWNER, Role.MANAGER)
  recordSupplierPayable(
    @Request() req: any,
    @Body() dto: RecordSupplierPayableDto,
  ) {
    return this.ledgersService.recordSupplierPayable(req.user.tenantId, dto);
  }

  @Post('suppliers/payment')
  @Roles(Role.OWNER, Role.MANAGER)
  paySupplierPayable(@Request() req: any, @Body() dto: PaySupplierPayableDto) {
    return this.ledgersService.paySupplierPayable(req.user.tenantId, dto);
  }
}
