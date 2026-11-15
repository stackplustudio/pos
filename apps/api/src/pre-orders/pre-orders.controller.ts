import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { PreOrdersService } from './pre-orders.service';
import {
  CreatePreOrderDto,
  FulfillPreOrderDto,
  CancelPreOrderDto,
} from './dto/pre-orders.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('pre-orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PreOrdersController {
  constructor(private readonly preOrdersService: PreOrdersService) {}

  @Post()
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  createPreOrder(@Request() req: any, @Body() dto: CreatePreOrderDto) {
    return this.preOrdersService.createPreOrder(
      req.user.tenantId,
      req.user.userId,
      dto,
    );
  }

  @Get()
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  listPreOrders(@Request() req: any) {
    return this.preOrdersService.listPreOrders(req.user.tenantId);
  }

  @Get('material-needs')
  @Roles(Role.OWNER, Role.MANAGER)
  getMaterialNeeds(@Request() req: any) {
    return this.preOrdersService.getMaterialNeeds(req.user.tenantId);
  }

  @Post(':id/fulfill')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  fulfillPreOrder(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: FulfillPreOrderDto,
  ) {
    return this.preOrdersService.fulfillPreOrder(
      req.user.tenantId,
      req.user.userId,
      id,
      dto,
    );
  }

  @Post(':id/cancel')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  cancelPreOrder(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: CancelPreOrderDto,
  ) {
    return this.preOrdersService.cancelPreOrder(
      req.user.tenantId,
      req.user.userId,
      id,
      dto,
    );
  }
}
