import { PrismaClient } from '@prisma/client';
  import { hash } from 'argon2';

  const prisma = new PrismaClient();

  const seed = async () => {
    console.log('Seeding database with tasks...');
    const { faker } = await import('@faker-js/faker');
    const { $Enums } = await import('@prisma/client');

    $Enums.ChatType.direct && console.log('Enums are working!');
  }

  seed()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });