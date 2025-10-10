import { prisma } from '@/lib/db';
import { getServerSession, Session } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';

export const POST = async (req: NextRequest) => {
  const data = await req.json();
  console.log(data);

  // const session: Session | null = await getServerSession(authOptions);
  // if (!session?.user || !session?.user?.email) {
  //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  // }
  // const user = await prisma.staff.findUnique({
  //   where: { email: session.user.email },
  // });
  // if (!user || !user.role || user.role !== 'admin') {
  //   return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  // }

  const { name, description, startDate, endDate } = data;
  if (!name || !description || !startDate || !endDate) {
    return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
  }

  const project = await prisma.project.create({
    data: {
      name,
      description,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
    },
  });

  return NextResponse.json({ project }, { status: 201 });
};
