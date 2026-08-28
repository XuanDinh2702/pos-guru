import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create categories
  const categoryNames = ['Thời trang', 'Phụ kiện', 'Công nghệ'];
  const categoryMap = new Map<string, number>();

  for (const name of categoryNames) {
    const category = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categoryMap.set(name, category.id);
  }

  // Initial products matching pos.html defaults
  const productsData = [
    { name: 'Áo thun basic', price: 150000, emoji: '👕', category: 'Thời trang', sku: 'AT-001', stock: 50 },
    { name: 'Quần jean slimfit', price: 450000, emoji: '👖', category: 'Thời trang', sku: 'QJ-002', stock: 30 },
    { name: 'Giày sneaker trắng', price: 890000, emoji: '👟', category: 'Thời trang', sku: 'SN-003', stock: 20 },
    { name: 'Balo laptop', price: 320000, emoji: '🎒', category: 'Phụ kiện', sku: 'BL-004', stock: 45 },
    { name: 'Tai nghe bluetooth', price: 590000, emoji: '🎧', category: 'Công nghệ', sku: 'TN-005', stock: 15 },
    { name: 'Đồng hồ thể thao', price: 1200000, emoji: '⌚', category: 'Công nghệ', sku: 'DH-006', stock: 10 },
    { name: 'Nón lưỡi trai', price: 120000, emoji: '🧢', category: 'Phụ kiện', sku: 'NLT-007', stock: 60 },
    { name: 'Ví da nam', price: 380000, emoji: '👛', category: 'Phụ kiện', sku: 'VD-008', stock: 25 },
  ];

  for (const p of productsData) {
    const categoryId = categoryMap.get(p.category);
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {
        name: p.name,
        price: p.price,
        emoji: p.emoji,
        categoryId,
        stock: p.stock,
      },
      create: {
        name: p.name,
        price: p.price,
        emoji: p.emoji,
        sku: p.sku,
        stock: p.stock,
        categoryId,
      },
    });
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
