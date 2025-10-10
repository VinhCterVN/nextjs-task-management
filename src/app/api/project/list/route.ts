import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';
import { Session } from 'next-auth';

export const GET = async () => {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get current staff info to check which projects they're part of
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    const projects = await prisma.project.findMany({
      include: {
        staff: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            imageUrl: true,
          },
        },
        tasks: {
          include: {
            staff: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            staff: true,
            tasks: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Add information about whether current staff has joined each project
    const projectsWithJoinInfo = projects.map((project) => ({
      ...project,
      hasJoined: project.staff.some((staff) => staff.id === currentStaff.id),
      canManage: currentStaff.role === 'admin' || currentStaff.role === 'manager',
      taskStats: {
        todo: project.tasks.filter((t) => t.status === 'todo').length,
        in_progress: project.tasks.filter((t) => t.status === 'in_progress').length,
        done: project.tasks.filter((t) => t.status === 'done').length,
      },
    }));

    return NextResponse.json(projectsWithJoinInfo, { status: 200 });
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};
