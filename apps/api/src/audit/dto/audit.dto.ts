export class SetApprovalPinDto {
  pin: string;
}

export class VerifyApprovalPinDto {
  approverId: string;
  pin: string;
  action: string;
  targetId?: string;
  reason?: string;
}

export class AuditQueryDto {
  cashierId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export class UpdateAuditThresholdsDto {
  voidRatioThresholdBps?: number;
  cashShortageMaxCount?: number;
}
