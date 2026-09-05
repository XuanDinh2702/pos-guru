import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create categories
  const categoryNames = ['Fashion', 'Accessories', 'Technology', 'Beauty', 'Homeware', 'Stationery', 'Sports'];
  const categoryMap = new Map<string, number>();

  for (const name of categoryNames) {
    const category = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categoryMap.set(name, category.id);
  }

  // The POS screen displays a 7 × 7 product grid, so seed 49 sellable products.
  const productsData = [
    { name: 'Basic T-shirt', price: 150000, emoji: '👕', category: 'Fashion', sku: 'AT-001', stock: 50 },
    { name: 'Slim-fit Jeans', price: 450000, emoji: '👖', category: 'Fashion', sku: 'QJ-002', stock: 30 },
    { name: 'White Sneakers', price: 890000, emoji: '👟', category: 'Fashion', sku: 'SN-003', stock: 20 },
    { name: 'Laptop Backpack', price: 320000, emoji: '🎒', category: 'Accessories', sku: 'BL-004', stock: 45 },
    { name: 'Bluetooth Headphones', price: 590000, emoji: '🎧', category: 'Technology', sku: 'TN-005', stock: 15 },
    { name: 'Sports Watch', price: 1200000, emoji: '⌚', category: 'Technology', sku: 'DH-006', stock: 10 },
    { name: 'Baseball Cap', price: 120000, emoji: '🧢', category: 'Accessories', sku: 'NLT-007', stock: 60 },
    { name: 'Leather Wallet', price: 380000, emoji: '👛', category: 'Accessories', sku: 'VD-008', stock: 25 },
    ...Array.from({ length: 41 }, (_, index) => {
      const number = index + 9;
      const category = categoryNames[index % categoryNames.length];
      const emojis = ['👔', '👗', '👜', '👞', '⌨️', '🖱️', '🔌', '📱', '🕶️', '💼', '🧥', '👚', '🎽', '🥾', '⌚', '📷', '🔋', '🎮', '🎒', '🧢', '👛', '🧣', '🧤', '👟', '💻', '🖨️', '🎧', '📦', '🛍️', '👓', '📲', '🔊', '🪑', '💡', '🔐', '🎁', '🧴', '🧸', '📔', '✏️', '🖼️'];
      return {
        name: `Product ${String(number).padStart(2, '0')}`,
        price: 100000 + (index % 8) * 50000,
        emoji: emojis[index],
        category,
        sku: `DEMO-${String(number).padStart(3, '0')}`,
        stock: 20 + (index % 5) * 10,
      };
    }),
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
