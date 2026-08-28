import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { CategoriesModule } from './categories/categories.module';
import { ProductsModule } from './products/products.module';
import { CustomersModule } from './customers/customers.module';
import { OrdersModule } from './orders/orders.module';
import { InventoryModule } from './inventory/inventory.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), '..', 'guru-pos-frontend'),
      exclude: ['/api/(.*)'],
      serveStaticOptions: {
        index: 'pos.html',
      },
    }),
    PrismaModule,
    CategoriesModule,
    ProductsModule,
    CustomersModule,
    OrdersModule,
    InventoryModule,
    DashboardModule,
  ],
})
export class AppModule {}
