import { Module } from '@nestjs/common';
import { InventoryOpsService } from './inventory-ops.service';
import { InventoryOpsController } from './inventory-ops.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [InventoryOpsController],
  providers: [InventoryOpsService],
  exports: [InventoryOpsService],
})
export class InventoryOpsModule {}
