import { NextRequest } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/db';

// GET /api/chat/events?conversationId=123 - Server-Sent Events for real-time chat
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get('conversationId');

  if (!conversationId) {
    return new Response('Missing conversationId', { status: 400 });
  }

  // Check authentication
  const session: Session | null = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return new Response('Unauthorized', { status: 401 });
  }

  // Get current staff
  const currentStaff = await prisma.staff.findUnique({
    where: { email: session.user.email },
  });

  if (!currentStaff) {
    return new Response('Staff not found', { status: 404 });
  }

  // Check if user is participant in this conversation
  const participation = await prisma.staffOnConversation.findFirst({
    where: {
      staffId: currentStaff.id,
      conversationId: parseInt(conversationId),
    },
  });

  if (!participation) {
    return new Response('Access denied', { status: 403 });
  }

  // Create a readable stream for Server-Sent Events
  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection message
      const initialMessage = `data: ${JSON.stringify({
        type: 'connected',
        message: 'Connected to chat',
        timestamp: new Date().toISOString(),
      })}\n\n`;

      controller.enqueue(new TextEncoder().encode(initialMessage));

      // Set up a simple polling mechanism to check for new messages
      // In a production app, you'd use a more sophisticated real-time system
      const pollInterval = setInterval(async () => {
        try {
          // Get the latest message for this conversation
          const latestMessage = await prisma.message.findFirst({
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
          });

          if (latestMessage) {
            // Check if this is a new message (you'd need to track last seen message ID)
            // For now, we'll send a heartbeat every 30 seconds
            const heartbeat = `data: ${JSON.stringify({
              type: 'heartbeat',
              timestamp: new Date().toISOString(),
            })}\n\n`;

            controller.enqueue(new TextEncoder().encode(heartbeat));
          }
        } catch (error) {
          console.error('Error polling for messages:', error);
        }
      }, 30000); // Poll every 30 seconds

      // Clean up on close
      const cleanup = () => {
        clearInterval(pollInterval);
        controller.close();
      };

      // Handle client disconnect
      request.signal.addEventListener('abort', cleanup);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control',
    },
  });
}
