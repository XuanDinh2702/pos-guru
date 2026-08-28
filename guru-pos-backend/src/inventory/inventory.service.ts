import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RestockDto } from './dto/restock.dto';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async getInventoryLevels() {
    return this.prisma.product.findMany({
      select: {
        id: true,
        name: true,
        sku: true,
        stock: true,
        category: {
          select: { name: true },
        },
        updatedAt: true,
      },
      orderBy: { stock: 'asc' },
    });
  }

  async restock(dto: RestockDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${dto.productId} not found`);
    }

    const updatedProduct = await this.prisma.product.update({
      where: { id: dto.productId },
      data: {
        stock: {
          increment: dto.changeQty,
        },
      },
    });

    const log = await this.prisma.inventoryLog.create({
      data: {
        productId: dto.productId,
        changeQty: dto.changeQty,
        type: 'RESTOCK',
        note: dto.note || 'Nhập hàng vào kho',
      },
    });

    return {
      message: 'Nhập kho thành công',
      product: updatedProduct,
      log,
    };
  }

  async getLogs(productId?: number) {
    const where: any = {};
    if (productId) {
      where.productId = productId;
    }

    return this.prisma.inventoryLog.findMany({
      where,
      include: {
        product: {
          select: { name: true, sku: true, emoji: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
