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

  // Get tasks assigned directly to the staff
  const directTasks = await prisma.task.findMany({
    where: { assignedTo: staffId },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          description: true,
        },
      },
    },
    skip,
    take: pageSize,
    orderBy: { createdAt: 'desc' },
  });

  // Get projects that the staff is part of
  const staffProjects = await prisma.project.findMany({
    where: {
      staff: {
        some: {
          id: staffId,
        },
      },
    },
    select: {
      id: true,
      name: true,
      description: true,
      tasks: {
        include: {
          staff: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          project: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  // Flatten project tasks and filter out tasks already assigned to this staff (to avoid duplicates)
  const projectTasks = staffProjects.flatMap((project) =>
    project.tasks.filter((task) => task.assignedTo !== staffId)
  );

  // Combine and sort all tasks
  const allTasks = [...directTasks, ...projectTasks].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Apply pagination to combined results
  const paginatedTasks = allTasks.slice(skip, skip + pageSize);

  const directTotal = await prisma.task.count({ where: { assignedTo: staffId } });
  const projectTasksTotal = projectTasks.length;
  const total = directTotal + projectTasksTotal;

  return NextResponse.json({
    tasks: paginatedTasks,
    total,
    directTasks: directTotal,
    projectTasks: projectTasksTotal,
    joinedProjects: staffProjects.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
    })),
  });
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
