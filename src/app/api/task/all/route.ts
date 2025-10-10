import { prisma } from '@/lib/db';
import { $Enums, Prisma } from '@prisma/client';
import Priority = $Enums.Priority;
import TaskCreateManyInput = Prisma.TaskCreateManyInput;
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

export const GET = async (req: Request) => {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json(
      { error: 'Unauthorized', message: 'You must be logged in to access this resource.' },
      { status: 401 }
    );

  const url = new URL(req.url);

  const staffId = parseInt(url.searchParams.get('staffId') || '0', 10);
  const page = parseInt(url.searchParams.get('page') || '1', 10);
  const pageSize = parseInt(url.searchParams.get('pageSize') || '10', 10);
  const skip = (page - 1) * pageSize;
  const tasks = await prisma.task.findMany({
    where: { assignedTo: staffId },
    include: { project: true },
    skip,
    take: pageSize,
    orderBy: { createdAt: 'desc' },
  });
  const total = await prisma.task.count({ where: { assignedTo: staffId } });
  return NextResponse.json({ tasks, total });
};

export const POST = async (req: NextRequest) => {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Partial<TaskCreateManyInput> | null = null;
  try {
    body = await req.json();
  } catch {}

  if (body && body.title) {
    const created = await prisma.task.create({
      data: {
        title: body.title,
        description: body.description || '',
        priority: body.priority ?? Priority.medium,
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        assignedTo: typeof body.assignedTo === 'number' ? body.assignedTo : null,
      },
    });
    return NextResponse.json({ task: created });
  }
  return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
};
