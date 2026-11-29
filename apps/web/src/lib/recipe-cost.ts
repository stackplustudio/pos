interface RecipeCostItem {
  jumlah_takaran: number;
  ingredient: { harga_beli_terakhir: number };
}

export function getRecipeCost(items: RecipeCostItem[]): number | null {
  if (items.length === 0 || items.some((item) => !Number.isFinite(Number(item.ingredient?.harga_beli_terakhir)) || Number(item.ingredient.harga_beli_terakhir) <= 0 || !Number.isFinite(Number(item.jumlah_takaran)) || Number(item.jumlah_takaran) <= 0)) return null;
  return items.reduce((total, item) => total + Number(item.jumlah_takaran) * Number(item.ingredient.harga_beli_terakhir), 0);
}
