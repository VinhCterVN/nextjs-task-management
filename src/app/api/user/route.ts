import { prisma } from '@/lib/db';
import { ar, faker } from '@faker-js/faker';
import { Prisma } from '@prisma/client';
import * as argon from 'argon2';
import { NextResponse } from 'next/server';

export const GET = async () => {
  return await prisma.user.findMany();
};

export const POST = async () => {
  const users: Prisma.UserCreateManyInput[] = Array.from({ length: 10 }).map((_, i) => ({
    name: faker.person.fullName,
    email: faker.internet.email(),
    image: faker.image.avatar(),
    passwordHash: argon.hash(faker.internet.password()),
    emailVerified: false,
  }));

  await prisma.user.createMany({ data: users });

  return NextResponse.json({ message: 'Users created successfully' }, { status: 201 });
};
