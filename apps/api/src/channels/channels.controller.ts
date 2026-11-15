import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ChannelsService } from './channels.service';
import {
  CreateChannelConfigDto,
  CreateChannelPriceDto,
} from './dto/channel.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role, OrderChannel } from '@prisma/client';

@Controller('channels')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.MANAGER)
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  @Get()
  findAll(@Request() req: any) {
    return this.channelsService.findAllConfigs(req.user.tenantId);
  }

  @Put('config')
  upsertConfig(@Request() req: any, @Body() dto: CreateChannelConfigDto) {
    return this.channelsService.upsertConfig(req.user.tenantId, dto);
  }

  @Delete('config/:channel')
  deleteConfig(@Request() req: any, @Param('channel') channel: OrderChannel) {
    return this.channelsService.deleteConfig(req.user.tenantId, channel);
  }

  @Get(':channel/prices')
  getPrices(@Request() req: any, @Param('channel') channel: OrderChannel) {
    return this.channelsService.findPricesForChannel(
      req.user.tenantId,
      channel,
    );
  }

  @Put('prices')
  upsertPrice(@Request() req: any, @Body() dto: CreateChannelPriceDto) {
    return this.channelsService.upsertChannelPrice(req.user.tenantId, dto);
  }

  @Get('report')
  getReport(
    @Request() req: any,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.channelsService.getChannelReport(
      req.user.tenantId,
      startDate,
      endDate,
    );
  }
}
