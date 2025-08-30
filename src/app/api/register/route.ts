import { prisma } from '@/lib/db';
import { hash } from 'argon2';
import { NextRequest } from 'next/server';

export const POST = async (req: NextRequest) => {
  const body = await req.json();
  const { email, password, name } = body;

  console.log('Registering user:', { email, name });

  if (!email || !password || !name) {
    return new Response('Missing email, password or name', { status: 400 });
  }

  try {
    const hashedPassword = await hash(password);
    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: hashedPassword,
      },
    });

    return new Response(
      JSON.stringify({
        message: 'User registered successfully',
        user: { id: user.id, email: user.email, name: user.name },
      }),
      {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return new Response('Registration failed', { status: 500 });
  }
};
