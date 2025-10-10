import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';
import { Session } from 'next-auth';

export const POST = async (req: NextRequest) => {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { teamId } = await req.json();

    if (!teamId) {
      return NextResponse.json({ error: 'Team ID is required' }, { status: 400 });
    }

    // Get current staff info
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    // Check if team exists
    const team = await prisma.team.findUnique({
      where: { id: parseInt(teamId) },
    });

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if staff is already in a team
    if (currentStaff.teamId) {
      return NextResponse.json(
        { error: 'You are already in a team. Please leave your current team first.' },
        { status: 400 }
      );
    }

    // Update staff to join the team
    await prisma.staff.update({
      where: { id: currentStaff.id },
      data: { teamId: parseInt(teamId) },
    });

    return NextResponse.json({ message: 'Successfully joined the team' }, { status: 200 });
  } catch (error) {
    console.error('Error joining team:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};
