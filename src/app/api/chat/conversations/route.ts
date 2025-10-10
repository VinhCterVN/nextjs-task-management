import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { CreateConversationRequest } from '@/lib/interfaces';
import { prisma } from '@/lib/db';



// GET /api/chat/conversations - Get all conversations for current user
export async function GET() {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get current staff
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    const conversations = await prisma.conversation.findMany({
      where: {
        participants: {
          some: {
            staffId: currentStaff.id,
          },
        },
      },
      include: {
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
        team: {
          select: {
            id: true,
            name: true,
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
      orderBy: { updatedAt: 'desc' },
    });

    const transformedConversations = conversations.map((conv) => {
      const lastMessage = conv.messages[0];
      const otherParticipants = conv.participants
        .filter((p) => p.staffId !== currentStaff.id)
        .map((p) => p.staff);

      let displayName = conv.name;
      if (conv.type === 'direct' && otherParticipants.length > 0) {
        displayName = otherParticipants[0].name;
      } else if (conv.type === 'team' && conv.team) {
        displayName = conv.team.name;
      } else if (conv.type === 'project' && conv.project) {
        displayName = conv.project.name;
      }

      return {
        id: conv.id,
        type: conv.type,
        name: displayName,
        createdAt: conv.createdAt.toISOString(),
        updatedAt: conv.updatedAt.toISOString(),
        lastMessage: lastMessage
          ? {
              id: lastMessage.id,
              content: lastMessage.content,
              createdAt: lastMessage.createdAt.toISOString(),
              sender: lastMessage.sender,
            }
          : null,
        participants: conv.participants.map((p) => ({
          id: p.id,
          staffId: p.staffId,
          conversationId: p.conversationId,
          joinedAt: p.joinedAt.toISOString(),
          staff: p.staff,
        })),
        teamId: conv.teamId,
        projectId: conv.projectId,
        team: conv.team,
        project: conv.project,
      };
    });

    return NextResponse.json({
      conversations: transformedConversations,
      total: transformedConversations.length,
    });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return NextResponse.json({ error: 'Failed to fetch conversations' }, { status: 500 });
  }
}

// POST /api/chat/conversations - Create a new conversation
export async function POST(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: CreateConversationRequest = await request.json();
    const { type, participantIds, name, teamId, projectId } = body;

    // Get current staff
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    // Validate participants exist
    const participants = await prisma.staff.findMany({
      where: { id: { in: participantIds } },
    });

    if (participants.length !== participantIds.length) {
      return NextResponse.json({ error: 'Some participants not found' }, { status: 400 });
    }

    // For direct chat, ensure only 2 participants
    if (type === 'direct' && participantIds.length !== 1) {
      return NextResponse.json(
        { error: 'Direct chat must have exactly 1 other participant' },
        { status: 400 }
      );
    }

    // Check if direct conversation already exists
    if (type === 'direct') {
      const existingConversation = await prisma.conversation.findFirst({
        where: {
          type: 'direct',
          participants: {
            every: {
              staffId: {
                in: [currentStaff.id, participantIds[0]],
              },
            },
          },
        },
        include: {
          participants: true,
        },
      });

      if (existingConversation) {
        return NextResponse.json({
          conversation: existingConversation,
          message: 'Conversation already exists',
        });
      }
    }

    // Create conversation
    const conversation = await prisma.conversation.create({
      data: {
        type,
        name,
        teamId,
        projectId,
        participants: {
          create: [{ staffId: currentStaff.id }, ...participantIds.map((id) => ({ staffId: id }))],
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
        team: {
          select: {
            id: true,
            name: true,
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
    });

    return NextResponse.json({
      conversation,
      message: 'Conversation created successfully',
    });
  } catch (error) {
    console.error('Error creating conversation:', error);
    return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
  }
}
