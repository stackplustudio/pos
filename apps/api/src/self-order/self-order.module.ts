import { Module } from '@nestjs/common';
import { SelfOrderService } from './self-order.service';
import { SelfOrderController } from './self-order.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [SelfOrderController],
  providers: [SelfOrderService],
  exports: [SelfOrderService],
})
export class SelfOrderModule {}
