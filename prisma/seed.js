import { PrismaClient } from '@prisma/client';
  import { hash } from 'argon2';

  const prisma = new PrismaClient();

  const seed = async () => {
    console.log('Seeding database with tasks...');
    const { faker } = await import('@faker-js/faker');
    const { $Enums } = await import('@prisma/client');

    // Create user objects with unique identifiable emails
    const users = await Promise.all(
      Array.from({ length: 10 }).map(async (_, i) => {
        const uniqueEmail = faker.internet.email();
        return {
          name: faker.person.fullName(),
          email: uniqueEmail,
          passwordHash: await hash(faker.internet.password()),
        };
      })
    );

    // Create users
    await prisma.user.createMany({
      data: users,
      skipDuplicates: true,
    });

    for (const userData of users) {
      const user = await prisma.user.findUnique({
        where: { email: userData.email }
      });

      if (user) {
        await prisma.staff.create({
          data: {
            name: userData.name,
            email: userData.email,
            imageUrl: faker.image.avatar(),
            role: [$Enums.Role.admin, $Enums.Role.manager, $Enums.Role.employee].sort(
              () => 0.5 - Math.random()
            )[0],
            userId: user.id
          },
        });
      }
    }
  };

  seed()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });