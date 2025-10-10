import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';

// GET /api/chat/team?teamId=123 - Get team chat for a team
export async function GET(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get('teamId');

    if (!teamId) {
      return NextResponse.json({ error: 'Team ID is required' }, { status: 400 });
    }

    // Get current staff
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    console.log({ id: currentStaff.id, teamId });

    // Check if current staff is member of this team
    const teamMembership = await prisma.staff.findFirst({
      where: {
        id: currentStaff.id,
        teamId: parseInt(teamId),
      },
    });

    if (!teamMembership) {
      return NextResponse.json({ error: 'Access denied to this team' }, { status: 403 });
    }

    // Get or create team conversation
    let conversation = await prisma.conversation.findFirst({
      where: {
        type: 'team',
        teamId: parseInt(teamId),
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
        team: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // If no conversation exists, create one
    if (!conversation) {
      // Get all team members
      const teamMembers = await prisma.staff.findMany({
        where: { teamId: parseInt(teamId) },
      });

      conversation = await prisma.conversation.create({
        data: {
          type: 'team',
          teamId: parseInt(teamId),
          participants: {
            create: teamMembers.map((member) => ({
              staffId: member.id,
            })),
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
          team: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    }

    // Transform conversation
    const lastMessage = conversation.messages[0];

    return NextResponse.json({
      conversation: {
        id: conversation.id,
        type: conversation.type,
        name: conversation.team?.name,
        createdAt: conversation.createdAt.toISOString(),
        updatedAt: conversation.updatedAt.toISOString(),
        lastMessage: lastMessage
          ? {
              id: lastMessage.id,
              content: lastMessage.content,
              createdAt: lastMessage.createdAt.toISOString(),
              sender: lastMessage.sender,
            }
          : null,
        participants: conversation.participants.map((p) => ({
          id: p.id,
          staffId: p.staffId,
          conversationId: p.conversationId,
          joinedAt: p.joinedAt.toISOString(),
          staff: p.staff,
        })),
        teamId: conversation.teamId,
        team: conversation.team,
      },
    });
  } catch (error) {
    console.error('Error getting team chat:', error);
    return NextResponse.json({ error: 'Failed to get team chat' }, { status: 500 });
  }
}

// POST /api/chat/team - Create or get team chat
export async function POST(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { teamId } = body;

    if (!teamId) {
      return NextResponse.json({ error: 'Team ID is required' }, { status: 400 });
    }

    // Get current staff
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    // Check if current staff is member of this team
    const teamMembership = await prisma.staff.findFirst({
      where: {
        id: currentStaff.id,
        teamId: teamId,
      },
    });

    if (!teamMembership) {
      return NextResponse.json({ error: 'Access denied to this team' }, { status: 403 });
    }

    // Check if team conversation already exists
    let conversation = await prisma.conversation.findFirst({
      where: {
        type: 'team',
        teamId: teamId,
      },
    });

    // If no conversation exists, create one
    if (!conversation) {
      // Get all team members
      const teamMembers = await prisma.staff.findMany({
        where: { teamId: teamId },
      });

      conversation = await prisma.conversation.create({
        data: {
          type: 'team',
          teamId: teamId,
          participants: {
            create: teamMembers.map((member) => ({
              staffId: member.id,
            })),
          },
        },
      });
    }

    return NextResponse.json({ conversationId: conversation.id });
  } catch (error) {
    console.error('Error creating/finding team chat:', error);
    return NextResponse.json({ error: 'Failed to create/find team chat' }, { status: 500 });
  }
}
