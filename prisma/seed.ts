import { PrismaClient } from '../src/generated/prisma';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Categories
  const categories = [
    { name: 'Apartment', description: 'Apartment living spaces' },
    { name: 'House', description: 'Family houses' },
    { name: 'Studio', description: 'Compact studio units' },
  ];
  for (const c of categories) {
    await prisma.propertyCategory.upsert({
      where: { name: c.name },
      update: { description: c.description ?? null },
      create: { name: c.name, description: c.description ?? null },
    });
  }

  // Users with dev passwords (hashed)
  const devPasswords: Record<string, string> = {
    'admin@example.com': 'Admin123!',
    'tenant@example.com': 'Tenant123!',
    'user@example.com': 'User123!',
  };

  const users = [
    {
      name: 'Admin One',
      email: 'admin@example.com',
      role: 'admin' as any,
      verified: true,
      profile_pic: null,
    },
    {
      name: 'Tenant One',
      email: 'tenant@example.com',
      role: 'tenant' as any,
      verified: true,
      profile_pic: null,
    },
    {
      name: 'User One',
      email: 'user@example.com',
      role: 'user' as any,
      verified: false,
      profile_pic: null,
    },
  ];

  for (const u of users) {
    const plain = devPasswords[u.email];
    const password_hash = plain ? await bcrypt.hash(plain, 10) : null;
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        role: u.role,
        password_hash,
        verified: u.verified,
        profile_pic: u.profile_pic,
      },
      create: {
        name: u.name,
        email: u.email,
        role: u.role,
        password_hash,
        verified: u.verified,
        profile_pic: u.profile_pic,
      },
    });
  }

  const tenant = await prisma.user.findUniqueOrThrow({
    where: { email: 'tenant@example.com' },
  });

  const user = await prisma.user.findUniqueOrThrow({
    where: { email: 'user@example.com' },
  });

  const apartmentCategory = await prisma.propertyCategory.findUnique({
    where: { name: 'Apartment' },
  });
  const houseCategory = await prisma.propertyCategory.findUnique({
    where: { name: 'House' },
  });
  const studioCategory = await prisma.propertyCategory.findUnique({
    where: { name: 'Studio' },
  });

  // Property
  const property = await prisma.property.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Sunny Apartments',
      description: 'Comfortable apartment units near city center',
      city: 'Jakarta',
      province: 'DKI Jakarta',
      address: 'Jl. Kebon Jeruk No. 123',
      images: ['https://example.com/img1.jpg', 'https://example.com/img2.jpg'],
      tenant_id: tenant.id,
      category_id: apartmentCategory?.id ?? null,
    },
  });

  // Rooms
  const roomStandard = await prisma.room.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Standard Room',
      price_base: '350000',
      capacity: 2,
      description: 'Standard room with basic amenities',
      images: ['https://example.com/room-standard.jpg'],
      property_id: property.id,
    },
  });

  const roomDeluxe = await prisma.room.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'Deluxe Room',
      price_base: '550000',
      capacity: 3,
      description: 'Deluxe room with extra space',
      images: ['https://example.com/room-deluxe.jpg'],
      property_id: property.id,
    },
  });

  // Additional Property: Bandung Family House
  const existingHouse = await prisma.property.findFirst({ where: { name: 'Bandung Family House' } });
  let bandungHouseId = existingHouse?.id;
  if (!bandungHouseId) {
    const created = await prisma.property.create({
      data: {
        name: 'Bandung Family House',
        description: 'Rumah keluarga nyaman dekat area wisata Lembang',
        city: 'Bandung',
        province: 'Jawa Barat',
        address: 'Jl. Setiabudi No. 45',
        images: ['https://images.unsplash.com/photo-1560185127-6a8c5a4f6f0b', 'https://images.unsplash.com/photo-1570129477492-45c003edd2be'],
        tenant_id: tenant.id,
        category_id: houseCategory?.id ?? null,
      },
      select: { id: true },
    });
    bandungHouseId = created.id;
    await prisma.room.createMany({
      data: [
        {
          name: 'Family Room',
          price_base: '750000',
          capacity: 4,
          description: 'Kamar luas untuk keluarga, dekat taman',
          images: ['https://images.unsplash.com/photo-1505692794403-34ff63a5f0f8'],
          property_id: bandungHouseId,
        },
        {
          name: 'Suite Room',
          price_base: '1200000',
          capacity: 5,
          description: 'Suite dengan ruang tamu dan dapur kecil',
          images: ['https://images.unsplash.com/photo-1505691938895-1758d7feb511'],
          property_id: bandungHouseId,
        },
      ],
      skipDuplicates: true,
    });
  }

  // Additional Property: Surabaya Smart Studio
  const existingStudio = await prisma.property.findFirst({ where: { name: 'Surabaya Smart Studio' } });
  let surabayaStudioId = existingStudio?.id;
  if (!surabayaStudioId) {
    const created = await prisma.property.create({
      data: {
        name: 'Surabaya Smart Studio',
        description: 'Studio efisien dekat pusat bisnis Surabaya',
        city: 'Surabaya',
        province: 'Jawa Timur',
        address: 'Jl. Basuki Rahmat No. 88',
        images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267', 'https://images.unsplash.com/photo-1524758631624-e2822e304c36'],
        tenant_id: tenant.id,
        category_id: studioCategory?.id ?? null,
      },
      select: { id: true },
    });
    surabayaStudioId = created.id;
    await prisma.room.createMany({
      data: [
        {
          name: 'Compact Studio',
          price_base: '450000',
          capacity: 2,
          description: 'Studio compact dengan fasilitas lengkap',
          images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267'],
          property_id: surabayaStudioId,
        },
        {
          name: 'Premium Studio',
          price_base: '650000',
          capacity: 2,
          description: 'Studio premium dengan pemandangan kota',
          images: ['https://images.unsplash.com/photo-1524758631624-e2822e304c36'],
          property_id: surabayaStudioId,
        },
      ],
      skipDuplicates: true,
    });
  }

  // Peak rates
  await prisma.peakRate.createMany({
    data: [
      {
        start_date: new Date('2025-12-20'),
        end_date: new Date('2026-01-05'),
        modifier_type: 'percent' as any,
        modifier_value: '20',
        apply_to_all_dates: true,
        room_id: roomStandard.id,
      },
      {
        start_date: new Date('2025-12-20'),
        end_date: new Date('2026-01-05'),
        modifier_type: 'nominal' as any,
        modifier_value: '100000',
        apply_to_all_dates: true,
        room_id: roomDeluxe.id,
      },
    ],
    skipDuplicates: true,
  });

  // Orders
  const order1 = await prisma.order.create({
    data: {
      start_date: new Date('2025-11-20'),
      end_date: new Date('2025-11-23'),
      total_price: '1050000',
      status: 'pending',
      user_id: user.id,
      room_id: roomStandard.id,
      payment_deadline: new Date('2025-11-19T23:59:59Z'),
    },
  });

  const order2 = await prisma.order.create({
    data: {
      start_date: new Date('2025-12-24'),
      end_date: new Date('2025-12-26'),
      total_price: '1300000',
      status: 'paid',
      user_id: user.id,
      room_id: roomDeluxe.id,
      payment_proof: 'https://example.com/payment-proof-123.jpg',
      payment_deadline: new Date('2025-12-23T23:59:59Z'),
    },
  });

  // Payments
  await prisma.payment.create({
    data: {
      amount: '1300000',
      method: 'transfer',
      paid_at: new Date('2025-12-23T10:00:00Z'),
      order_id: order2.id,
    },
  });

  // Reviews (one-to-one per order)
  await prisma.review.create({
    data: {
      rating: 5,
      comment: 'Great stay and friendly staff!',
      user_id: user.id,
      property_id: property.id,
      order_id: order2.id,
    },
  });

  // Password Reset Sample
  

  console.log('Seed selesai untuk semua model utama.');
}

main()
  .catch((e) => {
    console.error('Seed gagal:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
