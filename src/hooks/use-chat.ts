import { useState, useEffect, useCallback } from 'react';
import {
  Conversation,
  Message,
  CreateConversationRequest,
  SendMessageRequest,
} from '@/lib/interfaces';
import axios from 'axios';

// Hook for managing conversations
export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/chat/conversations');
      if (!response.ok) {
        throw new Error('Failed to fetch conversations');
      }

      const data = await response.json();
      setConversations(data.conversations || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  const createConversation = useCallback(async (request: CreateConversationRequest) => {
    try {
      const response = await fetch('/api/chat/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error('Failed to create conversation');
      }

      const data = await response.json();

      // Add new conversation to the list
      setConversations((prev) => [data.conversation, ...prev]);

      return data.conversation;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create conversation');
      throw err;
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  return {
    conversations,
    loading,
    error,
    refetch: fetchConversations,
    createConversation,
  };
}

export function useMessages(conversationId: number | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);

  const fetchMessages = useCallback(
    async (pageNum: number = 1, append: boolean = false) => {
      if (!conversationId) return;

      try {
        setLoading(true);
        setError(null);

        const response = await fetch(
          `/api/chat/messages?conversationId=${conversationId}&page=${pageNum}&limit=50`
        );

        if (!response.ok) throw new Error('Failed to fetch messages');

        const data = await response.json();

        if (append) {
          setMessages((prev) => [...data.messages, ...prev]);
        } else {
          setMessages(data.messages || []);
        }

        setHasMore(data.hasMore);
        setPage(pageNum);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    },
    [conversationId]
  );

  const sendMessage = useCallback(
    async (content: string) => {
      if (!conversationId) return;

      try {
        const request: SendMessageRequest = {
          content,
          conversationId,
        };
        const res = await axios.post('/api/chat/messages', request);
        const data = res.data;
        setMessages((prev) => [...prev, data.message]);
        return data.message;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to send message');
        throw err;
      }
    },
    [conversationId]
  );

  const loadMoreMessages = useCallback(() => {
    if (hasMore && !loading) {
      fetchMessages(page + 1, true);
    }
  }, [hasMore, loading, page, fetchMessages]);

  useEffect(() => {
    if (conversationId) {
      setMessages([]);
      setPage(1);
      setHasMore(true);
      fetchMessages(1, false);
    }
  }, [conversationId, fetchMessages]);

  return {
    messages,
    loading,
    error,
    hasMore,
    setMessages,
    sendMessage,
    loadMoreMessages,
    refetch: () => fetchMessages(1, false),
  };
}

// Hook for direct chat
export function useDirectChat() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createDirectChat = useCallback(async (targetStaffId: number) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/chat/direct', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ targetStaffId }),
      });

      if (!response.ok) {
        throw new Error('Failed to create direct chat');
      }

      const data = await response.json();
      return data.conversation;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create direct chat');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    createDirectChat,
    loading,
    error,
  };
}

// Hook for team chat
export function useTeamChat() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getTeamChat = useCallback(async (teamId: number) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/chat/team?teamId=${teamId}`);

      if (!response.ok) {
        console.error('Response not ok:', response.statusText);
        const errorText = await response.text();
        console.error('Error details:', errorText);
        throw new Error('Failed to get team chat');
      }

      const data = await response.json();
      return data.conversation;
    } catch (err) {
      console.error('Error fetching team chat:', err);
      setError(err instanceof Error ? err.message : 'Failed to get team chat');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    getTeamChat,
    loading,
    error,
  };
}

// Hook for project chat
export function useProjectChat() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getProjectChat = useCallback(async (projectId: number) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/chat/project?projectId=${projectId}`);

      if (!response.ok) {
        throw new Error('Failed to get project chat');
      }

      const data = await response.json();
      return data.conversation;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get project chat');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    getProjectChat,
    loading,
    error,
  };
}
