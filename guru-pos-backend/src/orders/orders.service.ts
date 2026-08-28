import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CheckoutDto } from './dto/checkout.dto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async checkout(dto: CheckoutDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Giỏ hàng không được rỗng');
    }

    const customerName = dto.customerName || 'Khách POS';
    const customerPhone = dto.customerPhone || '0900000000';
    const customerAddress = dto.customerAddress || '';
    const note = dto.note || '';
    const discount = dto.discount || 0;

    // Upsert customer
    let customerId: number | null = null;
    if (customerPhone) {
      const customer = await this.prisma.customer.upsert({
        where: { phone: customerPhone },
        update: {
          name: customerName,
          address: customerAddress || undefined,
          note: note || undefined,
        },
        create: {
          name: customerName,
          phone: customerPhone,
          address: customerAddress,
          note: note,
        },
      });
      customerId = customer.id;
    }

    const externalOrderId = `ORD-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    let subtotal = 0;
    const orderItemsData: Array<{
      productId: number;
      productName: string;
      price: number;
      quantity: number;
      lineTotal: number;
    }> = [];

    // Process items & update stock
    for (const item of dto.items) {
      const qty = item.qty || item.quantity || 1;
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId },
      });

      const productName = product ? product.name : item.name || `Sản phẩm #${item.productId}`;
      const price = product ? product.price : item.price || 0;
      const lineTotal = price * qty;

      subtotal += lineTotal;

      orderItemsData.push({
        productId: item.productId,
        productName,
        price,
        quantity: qty,
        lineTotal,
      });

      if (product) {
        // Decrease stock & log inventory movement
        await this.prisma.product.update({
          where: { id: product.id },
          data: {
            stock: {
              decrement: qty,
            },
          },
        });

        await this.prisma.inventoryLog.create({
          data: {
            productId: product.id,
            changeQty: -qty,
            type: 'SALE',
            note: `Bán tại POS - Mã đơn ${externalOrderId}`,
          },
        });
      }
    }

    const totalAmount = Math.max(0, subtotal - discount);

    const order = await this.prisma.order.create({
      data: {
        externalOrderId,
        customerId,
        customerName,
        customerPhone,
        customerAddress,
        note,
        subtotal,
        discount,
        totalAmount,
        status: 'COMPLETED',
        paymentMethod: 'CASH',
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
        customer: true,
      },
    });

    return {
      success: true,
      message: 'Thanh toán thành công',
      order,
    };
  }

  async findAll(search?: string) {
    const where: any = {};
    if (search) {
      where.OR = [
        { externalOrderId: { contains: search } },
        { customerName: { contains: search } },
        { customerPhone: { contains: search } },
      ];
    }

    return this.prisma.order.findMany({
      where,
      include: {
        items: true,
        customer: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        customer: true,
      },
    });
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }
    return order;
  }
}
