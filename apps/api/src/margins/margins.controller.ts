import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { MarginsService } from './margins.service';
import { ApplySuggestedPriceDto } from './dto/margins.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('margins')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.MANAGER)
export class MarginsController {
  constructor(private readonly marginsService: MarginsService) {}

  @Get('alerts')
  getMarginAlerts(@Request() req: any) {
    return this.marginsService.getMarginAlerts(req.user.tenantId);
  }

  @Get('suggested-price/:menuItemId')
  getSuggestedPrice(
    @Request() req: any,
    @Param('menuItemId') menuItemId: string,
  ) {
    return this.marginsService.getSuggestedPrice(req.user.tenantId, menuItemId);
  }

  @Post('apply-price')
  applySuggestedPrice(
    @Request() req: any,
    @Body() dto: ApplySuggestedPriceDto,
  ) {
    return this.marginsService.applySuggestedPrice(
      req.user.tenantId,
      req.user.userId,
      dto,
    );
  }
}
