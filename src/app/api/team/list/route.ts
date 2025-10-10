import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';
import { Session } from 'next-auth';

export const GET = async () => {
  const session: Session | null = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Get current staff info
  const currentStaff = await prisma.staff.findUnique({
    where: { email: session.user.email },
  });

  if (!currentStaff) {
    return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
  }

  const teams = await prisma.team.findMany({
    include: {
      staff: {
        select: {
          id: true,
          name: true,
          imageUrl: true,
          role: true,
        },
        where: {
          teamId: {
            not: null,
          },
        },
      },
      _count: {
        select: {
          staff: true,
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  // Add information about whether current staff has joined each team
  const teamsWithJoinInfo = teams.map((team) => ({
    ...team,
    hasJoined: currentStaff.teamId === team.id,
    memberCount: team._count.staff,
  }));

  return NextResponse.json(teamsWithJoinInfo, { status: 200 });
};
