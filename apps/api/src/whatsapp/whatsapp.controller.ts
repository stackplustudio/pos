import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { SendReceiptDto, UpdateWhatsAppSettingsDto } from './dto/whatsapp.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller()
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  /**
   * Endpoint publik struk digital — tanpa login (FR-201)
   * Tidak tampilkan HP penuh, rate limit global via ThrottlerGuard
   */
  @Get('r/:token')
  getPublicReceipt(@Param('token') token: string) {
    return this.whatsappService.getReceiptByToken(token);
  }

  // ====== Protected endpoints berikut =====

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('whatsapp/send-receipt')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  sendReceipt(@Request() req: any, @Body() dto: SendReceiptDto) {
    const body = `Terima kasih! Struk pembelian Anda tersedia di: /r/[token]`;
    return this.whatsappService.enqueueReceipt(
      req.user.tenantId,
      dto.orderId,
      dto.toPhone,
      body,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('whatsapp/settings')
  @Roles(Role.OWNER)
  getSettings(@Request() req: any) {
    return this.whatsappService.getSettings(req.user.tenantId);
  }

  /**
   * PATCH /settings/whatsapp — OWNER only (FR-201 Skenario 4)
   * MANAGER mencoba → HTTP 403
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Patch('settings/whatsapp')
  @Roles(Role.OWNER)
  updateSettings(@Request() req: any, @Body() dto: UpdateWhatsAppSettingsDto) {
    return this.whatsappService.updateSettings(req.user.tenantId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('whatsapp/messages')
  @Roles(Role.OWNER, Role.MANAGER)
  listMessages(
    @Request() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.whatsappService.listMessages(
      req.user.tenantId,
      page ? parseInt(page) : 1,
      limit ? Math.min(parseInt(limit), 100) : 20,
    );
  }
}
