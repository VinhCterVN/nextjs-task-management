import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

export const POST = async (req: NextRequest) => {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { taskId } = body;

    if (!taskId || typeof taskId !== 'number') {
      return NextResponse.json(
        { error: 'Task ID is required and must be a number' },
        { status: 400 }
      );
    }

    // Get current task status
    const currentTask = await prisma.task.findUnique({
      where: { id: taskId },
      select: { status: true },
    });

    if (!currentTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Toggle between 'todo' and 'done' (skip 'in_progress')
    const newStatus = currentTask.status === 'done' ? 'todo' : 'done';

    // Update the task status
    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        status: newStatus,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      task: updatedTask,
      message: `Task marked as ${newStatus}`,
    });
  } catch (error) {
    console.error('Error updating task status:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};
