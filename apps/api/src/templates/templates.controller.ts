import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { TemplatesService } from './templates.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('templates')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Get()
  findAll() {
    return this.templatesService.findAll();
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.templatesService.findOne(slug);
  }

  @Post(':slug/apply')
  @Roles(Role.OWNER, Role.MANAGER)
  apply(@Request() req: any, @Param('slug') slug: string) {
    return this.templatesService.applyTemplate(req.user.tenantId, slug);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN)
  create(@Body() createDto: CreateTemplateDto) {
    return this.templatesService.create(createDto);
  }
}
