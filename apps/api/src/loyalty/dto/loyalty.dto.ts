export class UpsertLoyaltyProgramDto {
  minSpend: number;
  stampsForReward: number;
  rewardNote: string;
  isActive?: boolean;
}

export class AddStampDto {
  customerPhone: string;
  customerName?: string;
  orderTotal: number;
  orderId?: string;
  marketingConsent?: boolean;
}

export class RedeemRewardDto {
  customerPhone: string;
  orderId?: string;
}

export class OptOutCustomerDto {
  customerPhone: string;
}
