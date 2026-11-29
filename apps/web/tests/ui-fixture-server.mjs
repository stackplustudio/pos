// Local fixtures keep browser checks independent of a tenant database.
import { createServer } from "node:http";

const now = new Date().toISOString();
const category = { id: "cat-ui", nama_kategori: "Kategori pengujian" };
const menu = { id: "menu-ui", nama: "Kopi pengujian", harga_jual: 18000, status: true, categoryId: category.id, category };
const ingredient = { id: "ingredient-ui", nama: "Bahan pengujian", satuan: "gr", stok_saat_ini: 6000, stok_minimum: 5000, harga_beli_terakhir: 32 };
const user = { id: "cashier-ui", name: "Kasir pengujian", email: "cashier@example.test", role: "KASIR", status: "ACTIVE" };
const settings = { id: "tenant-ui", nama_bisnis: "Outlet pengujian UI", pajak_persen: 0, lebar_printer: 58, alamat: "Alamat pengujian", no_hp: "", footer_struk: "Struk pengujian" };
const order = { id: "order-ui", tipe: "TAKEAWAY", status: "COMPLETED", total: 18000, subtotal: 18000, diskon: 0, pajak: 0, metode_bayar: "TUNAI", createdAt: now, kasir: user, orderItems: [{ id: "item-ui", qty: 1, harga: 18000, menuItem: menu }], tenant: settings };
const fixtures = {
  "/menu-items": [menu], "/categories": [category], "/ingredients": [ingredient],
  "/recipes/menu/menu-ui": [{ id: "recipe-ui", jumlah_takaran: 2, ingredient }],
  "/tables": [{ id: "table-ui", tenantId: "tenant-ui", qrToken: "token-ui", nomor_meja: "U1", area: "Area pengujian", status: "KOSONG" }],
  "/shifts/active": { id: "shift-ui", modal_awal: 200000, kas_sistem: 200000, waktu_buka: now },
  "/orders": [order],
  "/channels": [{ id: "channel-ui", channel: "GOFOOD", commissionBps: 2000, isActive: true }],
  "/channels/GOFOOD/prices": [{ menuItemId: "menu-ui", price: 22000 }],
  "/channels/GRABFOOD/prices": [], "/channels/SHOPEEFOOD/prices": [], "/channels/report": [],
  "/settings": settings,
  "/discounts": [{ id: "discount-ui", nama: "Diskon pengujian", tipe: "PERSENTASE", nilai: 10, status: true }],
  "/suppliers": [{ id: "supplier-ui", nama: "Supplier pengujian", kontak: "Kontak pengujian" }],
  "/purchase-orders": [],
  "/analytics/summary": { omzet: 18000, transaksi: 1, rataRata: 18000 },
  "/analytics/profit-loss": { pemasukan: 18000, subtotal: 18000, diskon: 0, pajak: 0, totalHPP: 64, labaKotor: 17936, marginLabaKotor: 99, pengeluaran: 0, labaBersih: 17936, transaksi: 1, rataRataTransaksi: 18000, topMenus: [], categories: [] },
  "/margins/alerts": { alerts: [], incompleteHppMenus: [] },
  "/loyalty/program": { minSpend: 25000, stampsForReward: 8, rewardNote: "Hadiah pengujian", isActive: true },
  "/loyalty/broadcast/list": { data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 1 } },
  "/audit/approvers": [{ id: "owner-ui", name: "Pemilik pengujian", role: "OWNER" }],
  "/audit/cashier": { data: [{ kasirId: user.id, kasirName: user.name, kasirEmail: user.email, totalOrders: 100, voidCount: 4, voidValue: 72000, voidRatioBps: 400, discountLogCount: 2, cashShortageCount: 0, isRedFlagged: true, flagReasons: ["Rasio void di atas ambang"] }], period: {} },
  "/inventory/stock-depletion-estimate": [{ ingredientId: ingredient.id, nama: ingredient.nama, satuan: ingredient.satuan, stokSaatIni: ingredient.stok_saat_ini, hasEnoughData: true, estimatedDaysRemaining: 2, displayStatus: "Cukup 2 hari" }],
  "/inventory/purchase-list/suggestions": [], "/pre-orders": [], "/pre-orders/material-needs": [],
  "/ledgers/customers": [], "/ledgers/suppliers": [], "/expenses": { data: [] },
  "/expenses/net-profit": { grossRevenue: 18000, totalHpp: 64, grossProfit: 17936, totalExpenses: 0, netProfit: 17936 },
  "/whatsapp/settings": { waReportEnabled: false, waReportHour: 21, ownerWaPhone: "" },
  "/whatsapp/messages": { data: [] },
  "/templates": [{ id: "template-ui", slug: "template-ui", name: "Usaha pengujian", version: 1, description: "Template untuk pemeriksaan UI, bukan data outlet.", data: { categories: [{ name: category.nama_kategori }], ingredients: [{ name: ingredient.nama, satuan: "gr", stok_minimum: 100 }], menuItems: [{ name: menu.nama, categoryName: category.nama_kategori, harga_jual: 18000, recipes: [{ ingredientName: ingredient.nama, jumlah_takaran: 2 }] }] } }],
  "/users": [user], "/users/cashier-ui": user,
  "/tenants": [],
  "/o/tenant-ui/token-ui": { tenant: { nama: settings.nama_bisnis, slug: "tenant-ui", pajakPersen: 0 }, table: { id: "table-ui", nomorMeja: "U1" }, menus: [{ ...menu, isAvailable: true, kategori: category.nama_kategori }] },
  "/o/tenant-ui": { tenant: settings, menus: [{ ...menu, isAvailable: true }] },
  "/r/receipt-ui-token": { order, expiresAt: now },
};

let mode = "data";
const requests = [];
const server = createServer(async (request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "http://localhost:3000");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  response.setHeader("Content-Type", "application/json");
  if (request.method === "OPTIONS") { response.writeHead(204); response.end(); return; }
  const url = new URL(request.url, "http://localhost:3001");
  if (url.pathname === "/__qa/mode") { mode = url.searchParams.get("value") || "data"; response.end(JSON.stringify({ mode })); return; }
  if (url.pathname === "/__qa/requests") { response.end(JSON.stringify(requests)); return; }
  let raw = "";
  for await (const chunk of request) raw += chunk;
  const body = raw ? JSON.parse(raw) : null;
  requests.push({ method: request.method, path: url.pathname, body });
  if (mode === "error") { response.writeHead(500); response.end(JSON.stringify({ message: "Kesalahan pengujian UI" })); return; }
  let data = fixtures[url.pathname];
  if (request.method !== "GET") {
    if (url.pathname === "/orders") data = { ...order, id: "order-ui-baru" };
    else if (url.pathname === "/whatsapp/send-receipt") data = { queued: true, receiptToken: "receipt-ui-token" };
    else if (url.pathname === "/auth/login") data = { access_token: "ui-test-only", user: { ...user, role: "OWNER" } };
    else if (url.pathname === "/inventory/stock-opname/sessions") data = { id: "opname-ui", startedAt: now };
    else if (url.pathname.endsWith("/confirm")) data = { id: "opname-ui", status: "CONFIRMED", discrepancies: [{ ingredientId: ingredient.id, nama: ingredient.nama, systemQty: 6000, physicalQty: 5990, delta: -10 }] };
    else if (url.pathname === "/templates/template-ui/apply") data = { success: true, appliedMenuItems: 1, appliedIngredients: 1, appliedCategories: 1, skippedItems: 1 };
    else if (url.pathname === "/o/tenant-ui/token-ui/order") data = { orderId: "self-order-ui", subtotal: 18000, pajak: 0, total: 18000, paymentMethod: body.paymentMethod, status: "NEW" };
    else data = { id: "created-ui", success: true };
  }
  if (mode === "empty" && Array.isArray(data)) data = [];
  if (data === undefined) { response.writeHead(404); response.end(JSON.stringify({ message: "Endpoint pengujian belum disiapkan" })); return; }
  response.end(JSON.stringify(data));
});
server.listen(3001, "127.0.0.1", () => console.log("UI test fixtures: http://127.0.0.1:3001 (no database)"));
