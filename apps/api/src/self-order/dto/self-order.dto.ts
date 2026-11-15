export class SelfOrderItemDto {
  menuItemId: string;
  qty: number;
  catatan?: string;
}

export class CreateSelfOrderDto {
  customerName?: string;
  customerPhone?: string;
  paymentMethod: 'CASHIER' | 'QRIS';
  items: SelfOrderItemDto[];
}

export class QrisWebhookDto {
  orderId: string;
  transactionStatus: string; // 'settlement' | 'capture' | 'expire' | 'cancel'
  signature: string;
}
