import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { InventoryOpsService } from './inventory-ops.service';
import {
  CreatePurchaseListDto,
  ReceivePurchaseListDto,
  SaveOpnameItemsDto,
} from './dto/inventory-ops.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryOpsController {
  constructor(private readonly inventoryOpsService: InventoryOpsService) {}

  // ===== FR-207: Purchase List =====

  @Get('purchase-list/suggestions')
  @Roles(Role.OWNER, Role.MANAGER)
  getPurchaseSuggestions(@Request() req: any) {
    return this.inventoryOpsService.getPurchaseSuggestions(req.user.tenantId);
  }

  @Post('purchase-list')
  @Roles(Role.OWNER, Role.MANAGER)
  createPurchaseList(@Request() req: any, @Body() dto: CreatePurchaseListDto) {
    return this.inventoryOpsService.createPurchaseList(req.user.tenantId, dto);
  }

  @Post('purchase-list/:id/receive')
  @Roles(Role.OWNER, Role.MANAGER)
  receivePurchaseList(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: ReceivePurchaseListDto,
  ) {
    return this.inventoryOpsService.receivePurchaseList(
      req.user.tenantId,
      id,
      dto,
    );
  }

  // ===== FR-208: Estimasi Sisa Stok =====

  @Get('stock-depletion-estimate')
  @Roles(Role.OWNER, Role.MANAGER)
  getStockDepletionEstimate(@Request() req: any) {
    return this.inventoryOpsService.getStockDepletionEstimates(
      req.user.tenantId,
    );
  }

  // ===== FR-209: Stok Opname =====

  @Post('stock-opname/sessions')
  @Roles(Role.OWNER, Role.MANAGER) // KASIR dilarang (FR-209 Skenario 4)
  createOpnameSession(@Request() req: any) {
    return this.inventoryOpsService.createOpnameSession(
      req.user.tenantId,
      req.user.userId,
    );
  }

  @Post('stock-opname/sessions/:id/items')
  @Roles(Role.OWNER, Role.MANAGER)
  saveOpnameItems(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: SaveOpnameItemsDto,
  ) {
    return this.inventoryOpsService.saveOpnameItems(req.user.tenantId, id, dto);
  }

  @Post('stock-opname/sessions/:id/confirm')
  @Roles(Role.OWNER, Role.MANAGER)
  confirmOpnameSession(@Request() req: any, @Param('id') id: string) {
    return this.inventoryOpsService.confirmOpnameSession(
      req.user.tenantId,
      id,
      req.user.userId,
    );
  }
}
