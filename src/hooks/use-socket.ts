import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Message } from '@/lib/interfaces';

interface UseSocketProps {
  conversationId: number | null;
  currentUserId: number | null;
  onNewMessage: (message: Message) => void;
  onMessageSent?: (message: Message) => void;
  onUserTyping?: (data: { userId: number; userName: string }) => void;
  onUserStoppedTyping?: (data: { userId: number }) => void;
}

export function useSocket({
  conversationId,
  currentUserId,
  onNewMessage,
  onMessageSent,
}: UseSocketProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const conversationIdRef = useRef(conversationId);
  const currentUserIdRef = useRef(currentUserId);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  useEffect(() => {
    const newSocket = io({
      path: '/api/socketio',
      addTrailingSlash: false,
    });

    newSocket.on('connect', () => {
      console.log('🟢 Socket.IO Connected to server. Socket ID:', newSocket.id);
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('🔴 Socket.IO Disconnected from server');
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('❌ Socket.IO Connection error:', error);
    });

    newSocket.on('new-message', (data) => {
      console.log('🔔 Received new-message:', data);

      if (data.senderId !== currentUserIdRef.current) {
        console.log('✅ Showing message from different user');
        onNewMessage(data.message);
      } else {
        console.log('❌ Ignoring message from same user');
      }
    });

    newSocket.on('message-sent', (data: { conversationId: number; message: Message }) => {
      console.log('📤 Received message-sent event:', data);
      if (data.conversationId === conversationId && onMessageSent) {
        onMessageSent(data.message);
      }
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  useEffect(() => {
    if (socket && conversationId) {
      socket.emit('join-conversation', conversationId);

      return () => {
        socket.emit('leave-conversation', conversationId);
      };
    }
  }, [socket, conversationId]);

  const sendMessage = (message: Message, conversationId: number) => {
    if (socket && isConnected) {
      socket.emit('send-message', {
        conversationId,
        message,
        senderId: message.senderId,
      });
      console.log('📨 Sent message via Socket.IO:', { conversationId, message });
    }
  };

  const startTyping = (conversationId: number, userId: number, userName: string) => {
    if (socket && isConnected) {
      socket.emit('typing-start', {
        conversationId,
        userId,
        userName,
      });

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Stop typing after 3 seconds of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        stopTyping(conversationId, userId);
      }, 3000);
    }
  };

  const stopTyping = (conversationId: number, userId: number) => {
    if (socket && isConnected) {
      socket.emit('typing-stop', {
        conversationId,
        userId,
      });

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
    }
  };

  return {
    socket,
    isConnected,
    sendMessage,
    startTyping,
    stopTyping,
  };
}
