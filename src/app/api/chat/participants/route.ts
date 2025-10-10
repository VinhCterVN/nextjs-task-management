import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { prisma } from '@/lib/db';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';

// GET /api/chat/participants?conversationId=123 - Get participants of a conversation
export async function GET(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversationId');

    if (!conversationId) {
      return NextResponse.json({ error: 'Conversation ID is required' }, { status: 400 });
    }

    // Get current staff
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    // Check if user is participant in this conversation
    const participation = await prisma.staffOnConversation.findFirst({
      where: {
        staffId: currentStaff.id,
        conversationId: parseInt(conversationId),
      },
    });

    if (!participation) {
      return NextResponse.json({ error: 'Access denied to this conversation' }, { status: 403 });
    }

    // Get all participants
    const participants = await prisma.staffOnConversation.findMany({
      where: { conversationId: parseInt(conversationId) },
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
      orderBy: { joinedAt: 'asc' },
    });

    const transformedParticipants = participants.map((p) => ({
      id: p.id,
      staffId: p.staffId,
      conversationId: p.conversationId,
      joinedAt: p.joinedAt.toISOString(),
      staff: p.staff,
    }));

    return NextResponse.json({
      participants: transformedParticipants,
      total: transformedParticipants.length,
    });
  } catch (error) {
    console.error('Error fetching participants:', error);
    return NextResponse.json({ error: 'Failed to fetch participants' }, { status: 500 });
  }
}

// POST /api/chat/participants - Add participants to a conversation
export async function POST(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { conversationId, participantIds } = body;

    if (!conversationId || !participantIds?.length) {
      return NextResponse.json(
        { error: 'Conversation ID and participant IDs are required' },
        { status: 400 }
      );
    }

    // Get current staff
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    // Check if user is participant in this conversation
    const participation = await prisma.staffOnConversation.findFirst({
      where: {
        staffId: currentStaff.id,
        conversationId,
      },
    });

    if (!participation) {
      return NextResponse.json({ error: 'Access denied to this conversation' }, { status: 403 });
    }

    // Validate that all participant IDs exist
    const staffMembers = await prisma.staff.findMany({
      where: { id: { in: participantIds } },
    });

    if (staffMembers.length !== participantIds.length) {
      return NextResponse.json({ error: 'Some participant IDs are invalid' }, { status: 400 });
    }

    // Check which participants are not already in the conversation
    const existingParticipants = await prisma.staffOnConversation.findMany({
      where: {
        conversationId,
        staffId: { in: participantIds },
      },
    });

    const existingStaffIds = existingParticipants.map((p) => p.staffId);
    const newParticipantIds = participantIds.filter((id: number) => !existingStaffIds.includes(id));

    if (newParticipantIds.length === 0) {
      return NextResponse.json({
        message: 'All participants are already in the conversation',
        addedCount: 0,
      });
    }

    // Add new participants
    const newParticipants = await prisma.staffOnConversation.createMany({
      data: newParticipantIds.map((staffId: number) => ({
        staffId,
        conversationId,
      })),
    });

    return NextResponse.json({
      message: 'Participants added successfully',
      addedCount: newParticipants.count,
      addedParticipantIds: newParticipantIds,
    });
  } catch (error) {
    console.error('Error adding participants:', error);
    return NextResponse.json({ error: 'Failed to add participants' }, { status: 500 });
  }
}

// DELETE /api/chat/participants - Remove participants from a conversation
export async function DELETE(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { conversationId, participantIds } = body;

    if (!conversationId || !participantIds?.length) {
      return NextResponse.json(
        { error: 'Conversation ID and participant IDs are required' },
        { status: 400 }
      );
    }

    // Get current staff
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    // Check if user is participant in this conversation
    const participation = await prisma.staffOnConversation.findFirst({
      where: {
        staffId: currentStaff.id,
        conversationId,
      },
    });

    if (!participation) {
      return NextResponse.json({ error: 'Access denied to this conversation' }, { status: 403 });
    }

    // Remove participants
    const result = await prisma.staffOnConversation.deleteMany({
      where: {
        conversationId,
        staffId: { in: participantIds },
      },
    });

    return NextResponse.json({
      message: 'Participants removed successfully',
      removedCount: result.count,
    });
  } catch (error) {
    console.error('Error removing participants:', error);
    return NextResponse.json({ error: 'Failed to remove participants' }, { status: 500 });
  }
}
