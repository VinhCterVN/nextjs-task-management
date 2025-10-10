import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    if (!projectId) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
    }

    // Get current staff
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    // Check if current staff is member of this project
    const projectMembership = await prisma.staff.findFirst({
      where: {
        id: currentStaff.id,
        projects: {
          some: {
            id: parseInt(projectId),
          },
        },
      },
    });

    if (!projectMembership) {
      return NextResponse.json({ error: 'Access denied to this project' }, { status: 403 });
    }

    // Get or create project conversation
    let conversation = await prisma.conversation.findFirst({
      where: {
        type: 'project',
        projectId: parseInt(projectId),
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
        project: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
    });

    // If no conversation exists, create one
    if (!conversation) {
      // Get all project members
      const projectMembers = await prisma.staff.findMany({
        where: {
          projects: {
            some: {
              id: parseInt(projectId),
            },
          },
        },
      });

      conversation = await prisma.conversation.create({
        data: {
          type: 'project',
          projectId: parseInt(projectId),
          participants: {
            create: projectMembers.map((member) => ({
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
          project: {
            select: {
              id: true,
              name: true,
              description: true,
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
        name: conversation.project?.name,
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
        projectId: conversation.projectId,
        project: conversation.project,
      },
    });
  } catch (error) {
    console.error('Error getting project chat:', error);
    return NextResponse.json({ error: 'Failed to get project chat' }, { status: 500 });
  }
}

// POST /api/chat/project - Create or get project chat
export async function POST(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { projectId } = body;

    if (!projectId) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
    }

    // Get current staff
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    // Check if current staff is member of this project
    const projectMembership = await prisma.staff.findFirst({
      where: {
        id: currentStaff.id,
        projects: {
          some: {
            id: projectId,
          },
        },
      },
    });

    if (!projectMembership) {
      return NextResponse.json({ error: 'Access denied to this project' }, { status: 403 });
    }

    // Check if project conversation already exists
    let conversation = await prisma.conversation.findFirst({
      where: {
        type: 'project',
        projectId: projectId,
      },
    });

    // If no conversation exists, create one
    if (!conversation) {
      // Get all project members
      const projectMembers = await prisma.staff.findMany({
        where: {
          projects: {
            some: {
              id: projectId,
            },
          },
        },
      });

      conversation = await prisma.conversation.create({
        data: {
          type: 'project',
          projectId: projectId,
          participants: {
            create: projectMembers.map((member) => ({
              staffId: member.id,
            })),
          },
        },
      });
    }

    return NextResponse.json({ conversationId: conversation.id });
  } catch (error) {
    console.error('Error creating/finding project chat:', error);
    return NextResponse.json({ error: 'Failed to create/find project chat' }, { status: 500 });
  }
}
