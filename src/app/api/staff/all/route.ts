import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { Session } from 'next-auth';

export const GET = async () => {
  try {
    
    const session: Session | null = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff || currentStaff.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const allStaff = await prisma.staff.findMany({
      include: {
        user: true,
        teams: true,
        projects: {
          select: {
            id: true,
            name: true,
          },
        },
        tasks: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
        _count: {
          select: {
            projects: true,
            tasks: true,
            notes: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    
    const staffData = allStaff.map((staff) => ({
      id: staff.id,
      name: staff.name,
      email: staff.email,
      role: staff.role,
      imageUrl: staff.imageUrl,
      teamId: staff.teamId,
      team: staff.teams.length > 0 
        ? {
            id: staff.teams[0].id,
            name: staff.teams[0].name,
          }
        : null,
      createdAt: staff.createdAt,
      updatedAt: staff.updatedAt,
      stats: {
        projectsCount: staff._count?.projects,
        tasksCount: staff._count?.tasks,
        notesCount: staff._count?.notes,
      },
    }));

    return NextResponse.json(staffData);
  } catch (error) {
    console.error('Error fetching all staff:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};
