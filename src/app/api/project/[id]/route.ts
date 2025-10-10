import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';
import { Session } from 'next-auth';

export const DELETE = async (req: NextRequest, { params }: { params: { id: string } }) => {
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

    // Check permissions (only admin or manager can delete projects)
    if (currentStaff.role !== 'admin' && currentStaff.role !== 'manager') {
      return NextResponse.json(
        { error: 'Only admin or manager can delete projects' },
        { status: 403 }
      );
    }

    const projectId = parseInt(params.id);
    if (isNaN(projectId)) {
      return NextResponse.json({ error: 'Invalid project ID' }, { status: 400 });
    }

    // Check if project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        tasks: true,
        staff: true,
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Delete project and related data in a transaction
    await prisma.$transaction(async (tx) => {
      // Delete all tasks in the project
      await tx.task.deleteMany({
        where: { projectId: projectId },
      });

      // Delete all conversations related to the project
      await tx.conversation.deleteMany({
        where: { projectId: projectId },
      });

      // Disconnect staff from project (handled automatically by Prisma)
      // Delete the project
      await tx.project.delete({
        where: { id: projectId },
      });
    });

    return NextResponse.json({ message: 'Project deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};
