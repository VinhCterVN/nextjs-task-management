import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';
import { Session } from 'next-auth';

export const POST = async () => {
  try {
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

    // Check if staff is in a team
    if (!currentStaff.teamId) {
      return NextResponse.json({ error: 'You are not in any team' }, { status: 400 });
    }

    // Update staff to leave the team
    await prisma.staff.update({
      where: { id: currentStaff.id },
      data: { teamId: null },
    });

    return NextResponse.json({ message: 'Successfully left the team' }, { status: 200 });
  } catch (error) {
    console.error('Error leaving team:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};
