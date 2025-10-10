import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { Session } from 'next-auth';

export const GET = async () => {
  try {
    const session: Session | null = await getServerSession(authOptions);

    if (!session || !session.user || !session.user.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const staff = await prisma.staff.findUnique({
      where: {
        email: session.user.email,
      },
      include: {
        user: true,
        teams: true,
        projects: true,
        tasks: {
          include: {
            project: true,
          },
        },
        notes: true,
      },
    });

    if (!staff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    return NextResponse.json(staff);
  } catch (error) {
    console.error('Error fetching staff:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};

export const POST = async () => {
  return new Response('Not implemented', { status: 501 });
};
