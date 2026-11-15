export class ApplySuggestedPriceDto {
  menuItemId: string;
  newPrice: number;
  reason?: string;
}

export class UpdateTargetMarginDto {
  targetMarginBps: number;
}
