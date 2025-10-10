import { prisma } from '@/lib/db';
import { getServerSession, Session } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';

export const POST = async (req: NextRequest) => {
  try {
    const data = await req.json();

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

    // Check permissions (admin or manager can create projects)
    if (currentStaff.role !== 'admin' && currentStaff.role !== 'manager') {
      return NextResponse.json(
        { error: 'Only admin or manager can create projects' },
        { status: 403 }
      );
    }

    const { name, description, startDate, endDate, staffIds, tasks } = data;

    if (!name || !description || !startDate) {
      return NextResponse.json(
        { error: 'Name, description, and start date are required' },
        { status: 400 }
      );
    }

    // Create project with staff and tasks in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create the project
      const project = await tx.project.create({
        data: {
          name,
          description,
          startDate: new Date(startDate),
          endDate: endDate ? new Date(endDate) : null,
        },
      });

      // Connect staff to project if provided
      if (staffIds && staffIds.length > 0) {
        await tx.project.update({
          where: { id: project.id },
          data: {
            staff: {
              connect: staffIds.map((id: number) => ({ id })),
            },
          },
        });
      }

      // Create tasks if provided
      if (tasks && tasks.length > 0) {
        await tx.task.createMany({
          data: tasks.map(
            (task: {
              title: string;
              description?: string;
              assignedTo?: number;
              priority?: string;
              status?: string;
              dueDate?: string;
            }) => ({
              title: task.title,
              description: task.description || '',
              projectId: project.id,
              assignedTo: task.assignedTo || null,
              priority: (task.priority as 'low' | 'medium' | 'high') || 'medium',
              status: (task.status as 'todo' | 'in_progress' | 'done') || 'todo',
              dueDate: task.dueDate ? new Date(task.dueDate) : null,
            })
          ),
        });
      }

      // Return project with related data
      return await tx.project.findUnique({
        where: { id: project.id },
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
          },
          _count: {
            select: {
              staff: true,
              tasks: true,
            },
          },
        },
      });
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};
