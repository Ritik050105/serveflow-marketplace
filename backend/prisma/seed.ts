import 'dotenv/config';
import { PrismaClient, Role, ProviderStatus, BookingStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function formatFutureDate(daysAhead: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date.toISOString().slice(0, 10);
}

async function main() {
  console.log('Seeding database...');

  const passwordHash = await bcrypt.hash('Password123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      name: 'Platform Admin',
      email: 'admin@demo.com',
      passwordHash,
      phone: '+1-555-0100',
      role: Role.ADMIN,
      providerStatus: ProviderStatus.APPROVED,
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: 'customer@demo.com' },
    update: {},
    create: {
      name: 'Aarav Sharma',
      email: 'customer@demo.com',
      passwordHash,
      phone: '+1-555-0101',
      role: Role.CUSTOMER,
      providerStatus: ProviderStatus.APPROVED,
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: 'customer2@demo.com' },
    update: {},
    create: {
      name: 'Maya Patel',
      email: 'customer2@demo.com',
      passwordHash,
      phone: '+1-555-0102',
      role: Role.CUSTOMER,
      providerStatus: ProviderStatus.APPROVED,
    },
  });

  const provider = await prisma.user.upsert({
    where: { email: 'provider@demo.com' },
    update: {},
    create: {
      name: 'Rohan Verma',
      email: 'provider@demo.com',
      passwordHash,
      phone: '+1-555-0201',
      role: Role.PROVIDER,
      providerStatus: ProviderStatus.APPROVED,
      specialty: 'Home Cleaning & AC Repair',
    },
  });

  const provider2 = await prisma.user.upsert({
    where: { email: 'provider2@demo.com' },
    update: {},
    create: {
      name: 'Vikram Nair',
      email: 'provider2@demo.com',
      passwordHash,
      phone: '+1-555-0202',
      role: Role.PROVIDER,
      providerStatus: ProviderStatus.APPROVED,
      specialty: 'Plumbing & Electrician',
    },
  });

  await prisma.user.upsert({
    where: { email: 'pending.provider@demo.com' },
    update: {},
    create: {
      name: 'Karan Mehta',
      email: 'pending.provider@demo.com',
      passwordHash,
      phone: '+1-555-0203',
      role: Role.PROVIDER,
      providerStatus: ProviderStatus.PENDING,
      specialty: 'Electrician',
    },
  });

  const serviceSeeds = [
    {
      name: 'Deep Home Cleaning (2 BHK)',
      category: 'Home Cleaning',
      description: 'Thorough room-by-room cleaning, kitchen degreasing, bathroom sanitization, and floor scrubbing.',
      basePrice: 79,
      durationMinutes: 120,
      isActive: true,
    },
    {
      name: 'Sofa & Upholstery Shampooing',
      category: 'Home Cleaning',
      description: 'Foam extraction and stain removal for up to 5-seater fabric sofas and cushions.',
      basePrice: 45,
      durationMinutes: 60,
      isActive: true,
    },
    {
      name: 'Tap, Sink & Pipe Leak Repair',
      category: 'Plumbing',
      description: 'Diagnosis and repair for leaking faucets, under-sink traps, and minor pipe joints.',
      basePrice: 35,
      durationMinutes: 60,
      isActive: true,
    },
    {
      name: 'Bathroom Drain Unclogging',
      category: 'Plumbing',
      description: 'High-pressure hydro-jetting and mechanical snaking for blocked bathroom and kitchen drains.',
      basePrice: 49,
      durationMinutes: 60,
      isActive: true,
    },
    {
      name: 'Switchboard & Socket Installation',
      category: 'Electrician',
      description: 'Safe replacement or installation of modular switches, power sockets, and MCB checks.',
      basePrice: 29,
      durationMinutes: 45,
      isActive: true,
    },
    {
      name: 'Ceiling Fan & Light Fixture Setup',
      category: 'Electrician',
      description: 'Mounting, wiring, and balancing for ceiling fans, chandeliers, or LED panel lights.',
      basePrice: 39,
      durationMinutes: 60,
      isActive: true,
    },
    {
      name: 'Split AC Foam-Jet Service',
      category: 'AC Repair',
      description: 'Indoor cooling coil wash, filter sanitization, drain line flush, and cooling performance check.',
      basePrice: 59,
      durationMinutes: 75,
      isActive: true,
    },
    {
      name: 'AC Gas Refill & Leak Check',
      category: 'AC Repair',
      description: 'Nitrogen pressure test, flare-nut tightening, and complete refrigerant top-up.',
      basePrice: 99,
      durationMinutes: 90,
      isActive: true,
    },
  ];

  const services = [];
  for (const s of serviceSeeds) {
    const existing = await prisma.service.findFirst({ where: { name: s.name } });
    if (existing) {
      services.push(existing);
    } else {
      services.push(await prisma.service.create({ data: s }));
    }
  }

  const existingBookings = await prisma.booking.count();
  if (existingBookings === 0 && services.length >= 6) {
    const tomorrow = formatFutureDate(1);
    const dayAfter = formatFutureDate(2);
    const pastDate = formatFutureDate(-2);

    const completedBooking = await prisma.booking.create({
      data: {
        customerId: customer.id,
        providerId: provider.id,
        serviceId: services[0].id,
        address: '402 Maple Residency, Indiranagar',
        notes: 'Please bring eco-friendly floor cleaner.',
        scheduledDate: pastDate,
        timeSlot: '09:00-11:00',
        status: BookingStatus.COMPLETED,
        totalPrice: services[0].basePrice,
      },
    });

    await prisma.review.create({
      data: {
        bookingId: completedBooking.id,
        customerId: customer.id,
        rating: 5,
        comment: 'Spotless work and very punctual!',
      },
    });

    await prisma.booking.createMany({
      data: [
        {
          customerId: customer.id,
          providerId: provider2.id,
          serviceId: services[2].id,
          address: '402 Maple Residency, Indiranagar',
          notes: 'Kitchen sink mixer is dripping.',
          scheduledDate: tomorrow,
          timeSlot: '11:00-13:00',
          status: BookingStatus.ACCEPTED,
          totalPrice: services[2].basePrice,
        },
        {
          customerId: customer2.id,
          providerId: provider.id,
          serviceId: services[6].id,
          address: '18 Oakwood Apartments, Koramangala',
          notes: 'Bedroom split AC cooling is weak.',
          scheduledDate: tomorrow,
          timeSlot: '14:00-16:00',
          status: BookingStatus.IN_PROGRESS,
          totalPrice: services[6].basePrice,
        },
        {
          customerId: customer2.id,
          providerId: null,
          serviceId: services[4].id,
          address: '18 Oakwood Apartments, Koramangala',
          notes: 'Two living room sockets need replacement.',
          scheduledDate: dayAfter,
          timeSlot: '09:00-11:00',
          status: BookingStatus.PENDING,
          totalPrice: services[4].basePrice,
        },
        {
          customerId: customer.id,
          providerId: null,
          serviceId: services[1].id,
          address: '402 Maple Residency, Indiranagar',
          notes: 'Rescheduled due to travel.',
          scheduledDate: dayAfter,
          timeSlot: '16:00-18:00',
          status: BookingStatus.CANCELLED,
          totalPrice: services[1].basePrice,
        },
      ],
    });
  }

  console.log('Seed completed successfully.');
  console.log('Demo accounts (password for all: Password123!):');
  console.log(`  Admin:    ${admin.email}`);
  console.log(`  Customer: ${customer.email}`);
  console.log(`  Provider: ${provider.email} (APPROVED)`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
