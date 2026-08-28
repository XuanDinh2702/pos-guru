import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats() {
    // Total products & low stock (< 15)
    const totalProducts = await this.prisma.product.count();
    const lowStockProducts = await this.prisma.product.count({
      where: { stock: { lte: 15 } },
    });

    // Total orders & revenue
    const totalOrders = await this.prisma.order.count();
    const aggregateRevenue = await this.prisma.order.aggregate({
      _sum: {
        totalAmount: true,
      },
    });

    // Revenue today
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const ordersToday = await this.prisma.order.count({
      where: { createdAt: { gte: startOfToday } },
    });

    const revenueToday = await this.prisma.order.aggregate({
      where: { createdAt: { gte: startOfToday } },
      _sum: { totalAmount: true },
    });

    // Recent orders
    const recentOrders = await this.prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });

    // Top selling products by order item quantity
    const topProducts = await this.prisma.orderItem.groupBy({
      by: ['productId', 'productName'],
      _sum: {
        quantity: true,
        lineTotal: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: 5,
    });

    return {
      totalProducts,
      lowStockProducts,
      totalOrders,
      totalRevenue: aggregateRevenue._sum.totalAmount || 0,
      ordersToday,
      revenueToday: revenueToday._sum.totalAmount || 0,
      recentOrders,
      topProducts,
    };
  }
}
