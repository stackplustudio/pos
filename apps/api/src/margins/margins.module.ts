import { Module } from '@nestjs/common';
import { MarginsService } from './margins.service';
import { MarginsController } from './margins.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [MarginsController],
  providers: [MarginsService],
  exports: [MarginsService],
})
export class MarginsModule {}
