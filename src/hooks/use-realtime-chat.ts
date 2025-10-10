import { useEffect, useRef, useCallback } from 'react';
import { Message } from '@/lib/interfaces';

interface UseRealtimeChatProps {
  conversationId: number | null;
  onNewMessage: (message: Message) => void;
  onMessageUpdate?: (message: Message) => void;
}

export function useRealtimeChat({
  conversationId,
  onNewMessage,
  onMessageUpdate,
}: UseRealtimeChatProps) {
  const eventSourceRef = useRef<EventSource | null>(null);

  const connect = useCallback(() => {
    if (!conversationId) return;

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const eventSource = new EventSource(`/api/chat/events?conversationId=${conversationId}`);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      console.log('Real-time chat connected');
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'new_message') {
          onNewMessage(data.message);
        } else if (data.type === 'message_update' && onMessageUpdate) {
          onMessageUpdate(data.message);
        }
      } catch (error) {
        console.error('Error parsing SSE message:', error);
      }
    };

    eventSource.onerror = (error) => {
      console.error('SSE connection error:', error);

      setTimeout(() => {
        if (eventSourceRef.current?.readyState === EventSource.CLOSED) {
          connect();
        }
      }, 3000);
    };

    return eventSource;
  }, [conversationId, onNewMessage, onMessageUpdate]);

  const disconnect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (conversationId) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [conversationId, connect, disconnect]);

  return {
    connect,
    disconnect,
    isConnected: eventSourceRef.current?.readyState === EventSource.OPEN,
  };
}
