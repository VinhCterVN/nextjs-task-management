import { prisma } from '@/lib/db';
import { hash } from 'argon2';
import { NextRequest } from 'next/server';
import { createUserWithStaff } from '@/lib/staff-utils';

export const POST = async (req: NextRequest) => {
  const { email, password, name } = await req.json();

  console.log('Registering user:', { email, name });

  if (!email || !password || !name) {
    return new Response('Missing email, password or name', { status: 400 });
  }

  try {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return new Response('User with this email already exists', { status: 409 });
    }

    const hashedPassword = await hash(password);

    // Create user and staff using the utility function
    const result = await createUserWithStaff({
      name,
      email,
      passwordHash: hashedPassword,
    });

    console.log('User and Staff created successfully:', {
      userId: result.user.id,
      staffId: result.staff.id,
      email: result.user.email,
      name: result.user.name,
      role: result.staff.role,
    });

    return new Response(
      JSON.stringify({
        message: 'User registered successfully',
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
        },
        staff: {
          id: result.staff.id,
          role: result.staff.role,
          teamId: result.staff.teamId,
        },
      }),
      {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Registration error:', error);

    // Handle specific Prisma errors
    if (error instanceof Error) {
      if (error.message.includes('Unique constraint')) {
        return new Response('User with this email already exists', { status: 409 });
      }
    }

    return new Response('Registration failed', { status: 500 });
  }
};
