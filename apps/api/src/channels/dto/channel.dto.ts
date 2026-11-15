import { OrderChannel } from '@prisma/client';

export class CreateChannelConfigDto {
  channel: OrderChannel;
  commissionBps: number;
  isActive?: boolean;
}

export class UpdateChannelConfigDto {
  commissionBps?: number;
  isActive?: boolean;
}

export class CreateChannelPriceDto {
  channel: OrderChannel;
  menuItemId: string;
  price: number;
}
