export class PurchaseItemInputDto {
  ingredientId: string;
  qty: number;
}

export class CreatePurchaseListDto {
  supplierId: string;
  items: PurchaseItemInputDto[];
}

export class ReceivePurchaseItemDto {
  ingredientId: string;
  receivedQty: number;
  purchasePrice?: number;
}

export class ReceivePurchaseListDto {
  items: ReceivePurchaseItemDto[];
}

export class OpnameItemInputDto {
  ingredientId: string;
  physicalQty: number;
}

export class SaveOpnameItemsDto {
  items: OpnameItemInputDto[];
}
