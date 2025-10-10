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

    const staffList = await prisma.staff.findMany({
      include: {
        user: true,
        teams: true,
        _count: { select: { projects: true, tasks: true, notes: true } },
      },
      orderBy: [{ role: 'asc' }, { teamId: 'asc' }, { name: 'asc' }],
    });

    const data = staffList.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      role: s.role,
      imageUrl: s.imageUrl,
      teamId: s.teamId,
      team: s.teams.length > 0 ? { id: s.teams[0].id,  name: s.teams[0].name } : null,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      stats: {
        projectsCount: s._count.projects,
        tasksCount: s._count.tasks,
        notesCount: s._count.notes,
      },
    }));

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching staff list:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};
