import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';

export const GET = async () => {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const teams = await prisma.team.findMany({
    orderBy: { id: 'asc' },
  });

  return NextResponse.json({ teams, total: teams.length }, { status: 200 });
};
