import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { createUserWithStaff } from '@/lib/staff-utils';
import { hash } from 'argon2';
import { Role } from '@prisma/client';
import { Session } from 'next-auth';

export const POST = async (req: NextRequest) => {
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

    const { name, email, password, role = 'employee', teamId } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    
    const validRoles: Role[] = ['admin', 'manager', 'employee'];
    if (role && !validRoles.includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
    }

    const hashedPassword = await hash(password);

    // Create user and staff with specified role
    const result = await createUserWithStaff(
      {
        name,
        email,
        passwordHash: hashedPassword,
      },
      {
        role: role as Role,
        teamId: teamId || null,
      }
    );

    return NextResponse.json(
      {
        message: 'Staff member created successfully',
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
        },
        staff: {
          id: result.staff.id,
          name: result.staff.name,
          email: result.staff.email,
          role: result.staff.role,
          teamId: result.staff.teamId,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating staff:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};
