import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CategoriesModule } from './categories/categories.module';
import { MenuItemsModule } from './menu-items/menu-items.module';
import { IngredientsModule } from './ingredients/ingredients.module';
import { RecipesModule } from './recipes/recipes.module';
import { ShiftsModule } from './shifts/shifts.module';
import { TablesModule } from './tables/tables.module';
import { OrdersModule } from './orders/orders.module';
import { StockMovementsModule } from './stock-movements/stock-movements.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { SettingsModule } from './settings/settings.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { DiscountsModule } from './discounts/discounts.module';
import { PurchaseOrdersModule } from './purchase-orders/purchase-orders.module';
import { TenantsModule } from './tenants/tenants.module';
// V2.0 Modules
import { TemplatesModule } from './templates/templates.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';
import { ExpensesModule } from './expenses/expenses.module';
import { ChannelsModule } from './channels/channels.module';
import { AuditModule } from './audit/audit.module';
// V2.1 & V2.2 Modules
import { SelfOrderModule } from './self-order/self-order.module';
import { InventoryOpsModule } from './inventory-ops/inventory-ops.module';
import { MarginsModule } from './margins/margins.module';
import { LedgersModule } from './ledgers/ledgers.module';
import { PreOrdersModule } from './pre-orders/pre-orders.module';
import { LoyaltyModule } from './loyalty/loyalty.module';

@Module({
  imports: [
    // Core V1
    PrismaModule,
    AuthModule,
    UsersModule,
    CategoriesModule,
    MenuItemsModule,
    IngredientsModule,
    RecipesModule,
    ShiftsModule,
    TablesModule,
    OrdersModule,
    StockMovementsModule,
    AnalyticsModule,
    SettingsModule,
    SuppliersModule,
    DiscountsModule,
    PurchaseOrdersModule,
    TenantsModule,
    // V2.0 — NusaKasir "Bikin Owner Jatuh Cinta"
    TemplatesModule,
    WhatsappModule,
    ExpensesModule,
    ChannelsModule,
    AuditModule,
    // V2.1 & V2.2 — "Bikin Operasional Lancar" & "Bikin Untung Naik"
    SelfOrderModule,
    InventoryOpsModule,
    MarginsModule,
    LedgersModule,
    PreOrdersModule,
    LoyaltyModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
