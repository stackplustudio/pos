import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { SelfOrderService } from './self-order.service';
import { CreateSelfOrderDto, QrisWebhookDto } from './dto/self-order.dto';

@Controller('o')
export class SelfOrderController {
  constructor(private readonly selfOrderService: SelfOrderService) {}

  /**
   * Mengambil data outlet & katalog menu digital publik tanpa meja (Katalog Umum)
   */
  @Get(':tenantSlug')
  getPublicMenuCatalog(@Param('tenantSlug') tenantSlug: string) {
    return this.selfOrderService.getTableAndMenu(tenantSlug, 'katalog');
  }

  /**
   * Mengambil data meja & menu aktif untuk halaman Self-Order (FR-206 Skenario 1)
   */
  @Get(':tenantSlug/:tableToken')
  getTableAndMenu(
    @Param('tenantSlug') tenantSlug: string,
    @Param('tableToken') tableToken: string,
  ) {
    return this.selfOrderService.getTableAndMenu(tenantSlug, tableToken);
  }

  /**
   * Pelanggan mengirimkan pesanan dari meja (FR-206 Skenario 2)
   */
  @Post(':tenantSlug/:tableToken/order')
  createSelfOrder(
    @Param('tenantSlug') tenantSlug: string,
    @Param('tableToken') tableToken: string,
    @Body() dto: CreateSelfOrderDto,
  ) {
    return this.selfOrderService.createSelfOrder(tenantSlug, tableToken, dto);
  }

  /**
   * Webhook QRIS Payment Gateway (FR-206 Skenario 3)
   */
  @Post('webhook/qris')
  @HttpCode(HttpStatus.OK)
  handleQrisWebhook(@Body() dto: QrisWebhookDto) {
    return this.selfOrderService.handleQrisWebhook(dto);
  }
}
