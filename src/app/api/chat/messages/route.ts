import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { SendMessageRequest } from '@/lib/interfaces';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';

// GET /api/chat/messages?conversationId=123&page=1&limit=50 - Get messages for a conversation
export async function GET(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversationId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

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

    // Get messages with pagination
    const skip = (page - 1) * limit;
    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where: { conversationId: parseInt(conversationId) },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              imageUrl: true,
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.message.count({
        where: { conversationId: parseInt(conversationId) },
      }),
    ]);

    // Transform messages to match frontend expectations
    const transformedMessages = messages.map((msg) => ({
      id: msg.id,
      content: msg.content,
      createdAt: msg.createdAt.toISOString(),
      senderId: msg.senderId,
      conversationId: msg.conversationId,
      sender: msg.sender,
    }));

    return NextResponse.json({
      messages: transformedMessages.reverse(), // Reverse to show oldest first
      total,
      hasMore: skip + limit < total,
      page,
      limit,
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
  }
}

// POST /api/chat/messages - Send a new message
export async function POST(request: NextRequest) {
  try {
    const session: Session | null = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: SendMessageRequest = await request.json();
    const { content, conversationId } = body;

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 });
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

    // Create message
    const message = await prisma.message.create({
      data: {
        content: content.trim(),
        senderId: currentStaff.id,
        conversationId,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            imageUrl: true,
            role: true,
          },
        },
      },
    });

    // Update conversation's updatedAt timestamp
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    // Emit Socket.IO event for real-time updates
    const transformedMessage = {
      id: message.id,
      content: message.content,
      createdAt: message.createdAt.toISOString(),
      senderId: message.senderId,
      conversationId: message.conversationId,
      sender: message.sender,
    };

    const io = (global as any).io;
    if (io) {
      console.log('🚀 Emitting Socket.IO events for message:', {
        conversationId,
        messageId: transformedMessage.id,
        senderId: currentStaff.id,
        roomName: `conversation-${conversationId}`,
      });

      io.to(`conversation-${conversationId}`).emit('new-message', {
        conversationId,
        message: transformedMessage,
        senderId: currentStaff.id,
      });

      io.emit('message-sent', {
        conversationId,
        message: transformedMessage,
      });
    } else {
      console.error('❌ Socket.IO instance not found in global');
    }

    return NextResponse.json({
      message: transformedMessage,
      success: true,
    });
  } catch (error) {
    console.error('Error sending message:', error);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}
