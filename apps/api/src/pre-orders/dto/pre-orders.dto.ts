export class PreOrderItemDto {
  menuItemId: string;
  qty: number;
  catatan?: string;
}

export class CreatePreOrderDto {
  customerName: string;
  customerPhone: string;
  pickupAt: string; // ISO date string
  dpAmount: number;
  paymentMethod: string;
  items: PreOrderItemDto[];
  catatan?: string;
}

export class FulfillPreOrderDto {
  paymentMethod: string;
  finalPaidAmount: number;
}

export class CancelPreOrderDto {
  refundDp: boolean;
  reason?: string;
  approverPin?: string; // Wajib jika refundDp === true
}
