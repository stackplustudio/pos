import {
  Controller,
  Get,
  Put,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { LoyaltyService } from './loyalty.service';
import {
  UpsertLoyaltyProgramDto,
  AddStampDto,
  RedeemRewardDto,
  OptOutCustomerDto,
} from './dto/loyalty.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('loyalty')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @Get('program')
  getProgram(@Request() req: any) {
    return this.loyaltyService.getLoyaltyProgram(req.user.tenantId);
  }

  @Put('program')
  @Roles(Role.OWNER, Role.MANAGER)
  updateProgram(@Request() req: any, @Body() dto: UpsertLoyaltyProgramDto) {
    return this.loyaltyService.upsertLoyaltyProgram(req.user.tenantId, dto);
  }

  @Post('stamps/add')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  addStamp(@Request() req: any, @Body() dto: AddStampDto) {
    return this.loyaltyService.addStampForOrder(req.user.tenantId, dto);
  }

  @Post('stamps/redeem')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  redeemReward(@Request() req: any, @Body() dto: RedeemRewardDto) {
    return this.loyaltyService.redeemReward(
      req.user.tenantId,
      req.user.userId,
      dto,
    );
  }

  @Post('stamps/void/:orderId')
  @Roles(Role.OWNER, Role.MANAGER)
  voidOrderStamps(@Request() req: any, @Param('orderId') orderId: string) {
    return this.loyaltyService.voidOrderStamps(req.user.tenantId, orderId);
  }

  @Get('broadcast/list')
  @Roles(Role.OWNER, Role.MANAGER)
  getBroadcastList(
    @Request() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('message') message?: string,
  ) {
    return this.loyaltyService.getBroadcastList(
      req.user.tenantId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
      message,
    );
  }

  @Post('broadcast/opt-out')
  @Roles(Role.OWNER, Role.MANAGER, Role.KASIR)
  optOutCustomer(@Request() req: any, @Body() dto: OptOutCustomerDto) {
    return this.loyaltyService.optOutCustomer(req.user.tenantId, dto);
  }
}
