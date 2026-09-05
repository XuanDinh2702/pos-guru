import { BadGatewayException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(search?: string) {
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { phone: { contains: search } },
      ];
    }
    return this.prisma.customer.findMany({
      where,
      include: {
        _count: {
          select: { orders: true },
        },
      },
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        orders: {
          include: { items: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    return customer;
  }

  async findByPhone(phone: string) {
    return this.prisma.customer.findUnique({
      where: { phone },
    });
  }

  async findLoyaltyCustomerByPhone(phone: string) {
    const baseUrl = process.env.LOYALTY_API_URL?.replace(/\/$/, '');
    const integrationKey = process.env.LOYALTY_INTEGRATION_KEY || 'dxfcgvhbkbkugugiygufufguibjkbjhbhb82374923bhbjh';
    const domain = process.env.LOYALTY_DOMAIN || 'https://pos.gurusolutions.vn/';
    if (!baseUrl) {
      throw new ServiceUnavailableException('Loyalty integration is not configured');
    }

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/integrations/integration/users?phone=${encodeURIComponent(phone)}`, {
        headers: {
          'x-integration-key': integrationKey,
          'x-domain': domain,
          Accept: 'application/json',
        },
      });
    } catch {
      throw new BadGatewayException('Unable to reach loyalty service');
    }

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new BadGatewayException(payload?.message || 'Loyalty lookup failed');
    }
    if (!payload?.found || !payload?.user) return { found: false };

    const user = payload.user;
    return {
      found: true,
      customer: {
        name: [user.firstName, user.lastName].filter(Boolean).join(' '),
        phone: user.phone,
        email: user.email,
        membershipTier: user.membershipTier?.name || 'Economy',
      },
    };
  }

  async findLoyaltyDiscountOptions(phone: string, items: unknown[], subtotal: number) {
    const baseUrl = process.env.LOYALTY_API_URL?.replace(/\/$/, '');
    const integrationKey = process.env.LOYALTY_INTEGRATION_KEY || 'dxfcgvhbkbkugugiygufufguibjkbjhbhb82374923bhbjh';
    const domain = process.env.LOYALTY_DOMAIN || 'https://pos.gurusolutions.vn/';
    if (!baseUrl) {
      throw new ServiceUnavailableException('Loyalty integration is not configured');
    }

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/integrations/integration/orders/promotions/applicable`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-integration-key': integrationKey,
          'x-domain': domain,
          Accept: 'application/json',
        },
        body: JSON.stringify({ phone, items, totalAmount: Number(subtotal || 0) }),
      });
    } catch {
      throw new BadGatewayException('Unable to reach loyalty service');
    }

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new BadGatewayException(payload?.message || 'Unable to load loyalty discounts');
    }
    if (payload?.found === false) return { found: false, options: [] };

    return {
      found: true,
      tier: payload?.tier || null,
      options: (payload?.applicablePromotions || []).map((promotion: any) => ({
        id: promotion.id,
        name: promotion.name,
        type: promotion.type,
        promotionType: promotion.promotionType,
        value: Number(promotion.value || 0),
        discountAmount: Number(promotion.discountAmount || 0),
        isApplicable: promotion.isApplicable !== false,
        minOrderValue: promotion.minOrderValue ? Number(promotion.minOrderValue) : null,
      })),
    };
  }

  async upsertCustomer(dto: CreateCustomerDto) {
    return this.prisma.customer.upsert({
      where: { phone: dto.phone },
      update: {
        name: dto.name,
        address: dto.address || undefined,
        note: dto.note || undefined,
      },
      create: dto,
    });
  }

  async create(dto: CreateCustomerDto) {
    return this.upsertCustomer(dto);
  }

  async update(id: number, dto: Partial<CreateCustomerDto>) {
    await this.findOne(id);
    return this.prisma.customer.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.customer.delete({
      where: { id },
    });
  }
}
