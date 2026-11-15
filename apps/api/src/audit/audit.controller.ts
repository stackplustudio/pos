import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuditService } from './audit.service';
import {
  VerifyApprovalPinDto,
  SetApprovalPinDto,
  AuditQueryDto,
} from './dto/audit.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  /**
   * Laporan audit kasir — OWNER & MANAGER only (FR-205 Skenario 1 & 4)
   */
  @Get('audit/cashier')
  @Roles(Role.OWNER, Role.MANAGER)
  getCashierAuditReport(@Request() req: any, @Query() query: AuditQueryDto) {
    return this.auditService.getCashierAuditReport(req.user.tenantId, {
      startDate: query.startDate,
      endDate: query.endDate,
      cashierId: query.cashierId,
    });
  }

  /**
   * Log audit aksi — OWNER & MANAGER only
   */
  @Get('audit/logs')
  @Roles(Role.OWNER, Role.MANAGER)
  listLogs(@Request() req: any, @Query() query: AuditQueryDto) {
    return this.auditService.listAuditLogs(req.user.tenantId, {
      page: query.page || 1,
      limit: query.limit || 20,
      cashierId: query.cashierId,
    });
  }

  /**
   * Set PIN approval — OWNER & MANAGER (untuk dirinya sendiri)
   */
  @Patch('auth/pin')
  @Roles(Role.OWNER, Role.MANAGER)
  setPin(@Request() req: any, @Body() dto: SetApprovalPinDto) {
    return this.auditService.setApprovalPin(req.user.userId, dto.pin);
  }

  /**
   * Mengambil daftar Manager & Owner yang dapat menyetujui approval (PIN)
   */
  @Get('audit/approvers')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  getApprovers(@Request() req: any) {
    return this.auditService.getApprovers(req.user.tenantId);
  }

  /**
   * Verifikasi PIN approval (FR-205 Skenario 2 & 3)
   * Dipakai saat kasir request void/diskon melebihi batas
   */
  @Post('audit/verify-pin')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  @HttpCode(HttpStatus.OK)
  verifyPin(@Request() req: any, @Body() dto: VerifyApprovalPinDto) {
    return this.auditService.verifyApprovalPin(
      dto.approverId,
      dto.pin,
      dto.action,
      dto.targetId,
      dto.reason,
      req.user.userId,
    );
  }
}
