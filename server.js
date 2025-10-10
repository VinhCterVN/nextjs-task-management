import { createServer } from 'http';
import next from 'next';
import { Server } from 'socket.io';

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = process.env.PORT || 3000;

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(handler);
  const io = new Server(httpServer, {
    path: '/api/socketio',
    addTrailingSlash: false,
    cors: {
      origin: dev ? 'http://localhost:3000' : process.env.NEXTAUTH_URL,
      methods: ['GET', 'POST'],
    },
  });

  global.io = io;

  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    socket.on('join-conversation', (conversationId) => {
      socket.join(`conversation-${conversationId}`);
      console.log(`User ${socket.id} joined conversation ${conversationId}`);
    });

    socket.on('leave-conversation', (conversationId) => {
      socket.leave(`conversation-${conversationId}`);
      console.log(`User ${socket.id} left conversation ${conversationId}`);
    });

    socket.on('send-message', (data) => {
      console.log('📨 Socket.IO send-message event received:', {
        from: socket.id,
        conversationId: data.conversationId,
        messageId: data.message?.id,
      });

      // Broadcast message to all users in the conversation
      socket.to(`conversation-${data.conversationId}`).emit('new-message', {
        conversationId: data.conversationId,
        message: data.message,
        senderId: data.senderId,
      });

      socket.emit('message-sent', {
        conversationId: data.conversationId,
        message: data.message,
      });

      console.log('📤 Emitted new-message to room conversation-' + data.conversationId);
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  httpServer
    .once('error', (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
    });
});
