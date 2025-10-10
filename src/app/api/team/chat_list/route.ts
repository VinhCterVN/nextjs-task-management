import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';

export const GET = async (request: NextRequest) => {
  const session: Session | null = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

	const availableTeams = await prisma.team.findMany({
		where: { staff: { some: { email: session.user.email } } },
		select: {
			id: true,
			name: true,
			_count: {
				select: { staff: true }
			},
		}
	})

	return NextResponse.json(availableTeams, { status: 200 });
};
