import { prisma } from '@/lib/db';
import { ar, faker } from '@faker-js/faker';
import { Prisma } from '@prisma/client';
import * as argon from 'argon2';
import { NextResponse } from 'next/server';

export const GET = async () => {
  return prisma.user.findMany();
};

export const POST = async () => {

  return NextResponse.json({ message: 'Users created successfully' }, { status: 201 });
};
