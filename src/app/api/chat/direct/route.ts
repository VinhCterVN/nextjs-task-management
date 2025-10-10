import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';

// POST /api/chat/direct - Create or get direct chat with another user
export async function POST(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { targetStaffId } = body;

    if (!targetStaffId) {
      return NextResponse.json({ error: 'Target staff ID is required' }, { status: 400 });
    }

    // Get current staff
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    // Validate target staff exists
    const targetStaff = await prisma.staff.findUnique({
      where: { id: targetStaffId },
    });

    if (!targetStaff) {
      return NextResponse.json({ error: 'Target staff not found' }, { status: 404 });
    }

    // Check if direct conversation already exists
    const existingConversation = await prisma.conversation.findFirst({
      where: {
        type: 'direct',
        participants: {
          every: {
            staffId: {
              in: [currentStaff.id, targetStaffId],
            },
          },
        },
      },
      include: {
        participants: {
          include: {
            staff: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
                role: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
          },
        },
      },
    });

    if (existingConversation) {
      return NextResponse.json({ conversationId: existingConversation.id });
    }

    // Create new direct conversation
    const conversation = await prisma.conversation.create({
      data: {
        type: 'direct',
        participants: {
          create: [{ staffId: currentStaff.id }, { staffId: targetStaffId }],
        },
      },
    });

    return NextResponse.json({ conversationId: conversation.id });
  } catch (error) {
    console.error('Error creating direct chat:', error);
    return NextResponse.json({ error: 'Failed to create direct chat' }, { status: 500 });
  }
}
