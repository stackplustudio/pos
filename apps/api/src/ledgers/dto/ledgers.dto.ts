export class RecordCustomerKasbonDto {
  customerName: string;
  customerPhone: string;
  amount: number;
  orderId?: string;
  approverPin?: string; // Diperlukan jika saldo melebihi creditLimit
}

export class PayCustomerKasbonDto {
  customerId: string;
  amount: number;
  paymentMethod: 'TUNAI' | 'TRANSFER';
  kasirId?: string;
}

export class RecordSupplierPayableDto {
  supplierId: string;
  amount: number;
  stockInId?: string;
}

export class PaySupplierPayableDto {
  supplierId: string;
  amount: number;
  paymentMethod: string;
}
