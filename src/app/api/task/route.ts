import { prisma } from '@/lib/db';
import { faker } from '@faker-js/faker';
import { $Enums, Prisma, Task } from '@prisma/client';
import Priority = $Enums.Priority;
import TaskCreateManyInput = Prisma.TaskCreateManyInput;
import { NextResponse } from 'next/server';

export const GET = async (req: Request) => {
  return Response.json({ tasks: await prisma.task.findMany() });
};

export const POST = async (req: Request) => {
  console.log('Generating tasks...');
  const tasks: TaskCreateManyInput[] = Array.from({ length: 100 }).map(() => ({
    title: faker.lorem.sentence(),
    description: faker.lorem.paragraph(),
    priority: Priority.medium,
    status: 'todo',
    createdAt: new Date(),
    updatedAt: new Date(),
    dueDate: faker.date.soon(),
    assignedTo: 0,
    projectId: 0,
  }));

  console.log(tasks);

  await prisma.task.createMany({
    data: tasks,
  });

  return NextResponse.json({ tasks: await prisma.task.findMany() });
};
