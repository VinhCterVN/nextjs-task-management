'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useConversations, useMessages } from '@/hooks/use-chat';
import { useCurrentStaff } from '@/hooks/use-current-staff';
import { useSocket } from '@/hooks/use-socket';
import { NewChatModal } from '@/components/new-chat-modal';
import {
  getConversationDisplayName,
  getConversationAvatar,
  formatMessageTime,
  formatMessageTimestamp,
  sortConversationsByActivity,
  filterConversations,
  validateMessageContent,
  isMessageFromCurrentUser,
} from '@/lib/chat-utils';
import {
  Search,
  Send,
  Paperclip,
  Smile,
  MoreVertical,
  Phone,
  Video,
  Info,
  Users,
  ImageIcon,
  MessageCircle,
  Plus,
} from 'lucide-react';
import { Message } from '@/lib/interfaces';

export default function ChatsPage() {
  const [selectedChatId, setSelectedChatId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [isInitializingChat, setIsInitializingChat] = useState(false);

  const searchParams = useSearchParams();
  const { staff: currentStaff, loading: staffLoading } = useCurrentStaff();

  const {
    conversations,
    loading: conversationsLoading,
    error: conversationsError,
    refetch: refetchConversations,
  } = useConversations();

  const {
    messages,
    setMessages,
    loading: messagesLoading,
    error: messagesError,
    sendMessage,
    hasMore,
    loadMoreMessages,
  } = useMessages(selectedChatId);

  const { isConnected } = useSocket({
    conversationId: selectedChatId,
    currentUserId: currentStaff?.id || null,
    onNewMessage: (message: Message) => {
      setMessages((prev) => [...prev, message]);
    },
    onMessageSent: (message: Message) => {
      setMessages((prev) => [...prev, message]);
    },
  });

  // Handle URL parameters to create/find conversations
  useEffect(() => {
    if (!currentStaff || conversationsLoading || !searchParams) return;

    const userId = searchParams.get('userId');
    const projectId = searchParams.get('projectId');
    const teamId = searchParams.get('teamId');

    if (userId || projectId || teamId) {
      handleCreateOrFindConversation({ userId, projectId, teamId });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStaff, conversationsLoading, searchParams]);

  const handleCreateOrFindConversation = async ({
    userId,
    projectId,
    teamId,
  }: {
    userId?: string | null;
    projectId?: string | null;
    teamId?: string | null;
  }) => {
    setIsInitializingChat(true);
    try {
      let response;

      if (userId) {
        // Create or find direct conversation
        response = await fetch('/api/chat/direct', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetStaffId: parseInt(userId) }),
        });
      } else if (projectId) {
        // Create or find project conversation
        response = await fetch('/api/chat/project', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectId: parseInt(projectId) }),
        });
      } else if (teamId) {
        // Create or find team conversation
        response = await fetch('/api/chat/team', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ teamId: parseInt(teamId) }),
        });
      }

      if (response?.ok) {
        const data = await response.json();
        setSelectedChatId(data.conversationId);
        // Refetch conversations to include the new/found one
        refetchConversations();

        // Clear URL parameters
        window.history.replaceState({}, '', '/chats');
      }
    } catch (error) {
      console.error('Failed to create/find conversation:', error);
    } finally {
      setIsInitializingChat(false);
    }
  };

  const filteredConversations = currentStaff
    ? sortConversationsByActivity(filterConversations(conversations, searchQuery, currentStaff.id))
    : [];

  const selectedConversation = conversations.find((c) => c.id === selectedChatId);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedChatId || !currentStaff) return;

    const validation = validateMessageContent(newMessage);
    if (!validation.isValid) {
      alert(validation.error);
      return;
    }

    try {
      await sendMessage(newMessage.trim());
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleConversationSelect = (conversationId: number) => {
    setSelectedChatId(conversationId);
  };

  // Handle new conversation created
  const handleConversationCreated = (conversationId: number) => {
    setSelectedChatId(conversationId);
    refetchConversations();
  };

  // Show loading state
  if (staffLoading || conversationsLoading || isInitializingChat) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <MessageCircle className="w-8 h-8 text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            {isInitializingChat ? 'Creating conversation...' : 'Loading conversations...'}
          </h3>
        </div>
      </div>
    );
  }

  // Show error state
  if (conversationsError) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <MessageCircle className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Error loading conversations
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{conversationsError}</p>
          <Button onClick={refetchConversations}>Try Again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-120px)]">
      {/* Chat List Sidebar */}
      <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Chats</h1>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowNewChatModal(true)}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <Plus className="w-5 h-5" />
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-4 h-4" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-4 text-center">
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageCircle className="w-8 h-8 text-gray-400 dark:text-gray-500" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No conversations yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Start a new conversation to get chatting
              </p>
              <Button onClick={() => setShowNewChatModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                New Chat
              </Button>
            </div>
          ) : (
            filteredConversations.map((conversation) => {
              if (!currentStaff) return null;

              const displayName = getConversationDisplayName(conversation, currentStaff.id);
              const avatar = getConversationAvatar(conversation, currentStaff.id);
              const lastMessageTime = conversation.lastMessage?.createdAt || conversation.updatedAt;

              return (
                <div
                  key={conversation.id}
                  onClick={() => handleConversationSelect(conversation.id)}
                  className={`p-4 border-b border-gray-100 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                    selectedChatId === conversation.id
                      ? 'bg-blue-50 dark:bg-blue-900/20 border-r-2 border-r-blue-500'
                      : ''
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <div className="relative">
                      {conversation.type === 'direct' ? (
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={avatar || '/placeholder.svg'} />
                          <AvatarFallback className="bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white">
                            {displayName
                              .split(' ')
                              .map((n) => n[0])
                              .join('')}
                          </AvatarFallback>
                        </Avatar>
                      ) : (
                        <div className="relative w-12 h-12">
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                            <Users className="w-6 h-6 text-white" />
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                          {displayName}
                        </h3>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {formatMessageTime(lastMessageTime)}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 truncate mt-1">
                        {conversation.lastMessage?.content || 'No messages yet'}
                      </p>
                      {conversation.type !== 'direct' && (
                        <div className="flex items-center mt-2">
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {conversation.participants.length} members
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Content */}
      <div className="flex-1 flex flex-col bg-gray-50 dark:bg-gray-900">
        {selectedConversation && currentStaff ? (
          <>
            {/* Chat Header */}
            <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    {selectedConversation.type === 'direct' ? (
                      <Avatar className="w-10 h-10">
                        <AvatarImage
                          src={
                            getConversationAvatar(selectedConversation, currentStaff.id) ||
                            '/placeholder.svg'
                          }
                        />
                        <AvatarFallback className="bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white">
                          {getConversationDisplayName(selectedConversation, currentStaff.id)
                            .split(' ')
                            .map((n) => n[0])
                            .join('')}
                        </AvatarFallback>
                      </Avatar>
                    ) : (
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                        <Users className="w-5 h-5 text-white" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {getConversationDisplayName(selectedConversation, currentStaff.id)}
                    </h2>
                    <div className="flex items-center space-x-2">
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {!(selectedConversation.type === 'direct') &&
                          `${selectedConversation.participants.length} members`}
                      </p>
                      {isConnected && (
                        <div className="flex items-center space-x-1">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-xs text-green-600 dark:text-green-400">Live</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {selectedConversation.type === 'direct' && (
                    <>
                      <Button variant="ghost" size="icon">
                        <Phone className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon">
                        <Video className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                  <Button variant="ghost" size="icon">
                    <Info className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messagesLoading ? (
                <div className="flex justify-center items-center h-full">
                  <div className="text-center">
                    <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Loading messages...</p>
                  </div>
                </div>
              ) : messagesError ? (
                <div className="flex justify-center items-center h-full">
                  <div className="text-center">
                    <p className="text-sm text-red-500 mb-2">Error loading messages</p>
                    <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
                      Retry
                    </Button>
                  </div>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex justify-center items-center h-full">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <MessageCircle className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                      No messages yet
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      Start the conversation by sending a message
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {hasMore && (
                    <div className="flex justify-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={loadMoreMessages}
                        disabled={messagesLoading}
                        className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                      >
                        Load more messages
                      </Button>
                    </div>
                  )}
                  {messages.map((message) => {
                    const isCurrentUser = isMessageFromCurrentUser(message, currentStaff.id);
                    const senderName = message.sender?.name || 'Unknown';

                    return (
                      <div
                        key={message.id}
                        className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} w-full`}
                        >
                          <div
                            className={`flex space-x-2 max-w-xs lg:max-w-md ${
                              isCurrentUser ? 'flex-row-reverse space-x-reverse' : ''
                            }`}
                          >
                            {/* Avatar */}
                            <Avatar className={`w-8 h-8 flex-shrink-0 ${selectedConversation.type !== 'direct' && 'self-center mb-2'} mt-[2px]`}>
                              <AvatarImage src={message.sender?.imageUrl || '/placeholder.svg'} />
                              <AvatarFallback className="bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white text-xs">
                                {senderName
                                  .split(' ')
                                  .map((n) => n[0])
                                  .join('')}
                              </AvatarFallback>
                            </Avatar>

                            {/* Chat bubble container */}
                            <div
                              className={`flex flex-col ${
                                isCurrentUser ? 'items-end' : 'items-start'
                              } w-full`}
                            >
                              {/* Tên người gửi (chỉ hiện khi là chat nhóm và không phải current user) */}
                              {!isCurrentUser && selectedConversation.type !== 'direct' && (
                                <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 leading-none pl-1">
                                  {senderName}
                                </span>
                              )}

                              {/* Nội dung tin nhắn */}
                              <div
                                className={`rounded-2xl px-4 py-2 break-words ${
                                  isCurrentUser
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-600'
                                }`}
                              >
                                <p className="text-sm">{message.content}</p>
                              </div>

                              {/* Timestamp */}
                              <span
                                className={`text-xs text-gray-500 dark:text-gray-400 mt-1 ${
                                  isCurrentUser ? 'text-right pr-1' : 'text-left pl-1'
                                }`}
                              >
                                {formatMessageTimestamp(message.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            {/* Message Input */}
            <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center space-x-2">
                <Button variant="ghost" size="icon">
                  <Paperclip className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon">
                  <ImageIcon className="w-4 h-4" />
                </Button>
                <div className="flex-1 relative">
                  <Input
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyUp={(e) => e.key === 'Enter' && handleSendMessage()}
                    className="pr-10 bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                    disabled={messagesLoading}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 transform -translate-y-1/2"
                  >
                    <Smile className="w-4 h-4" />
                  </Button>
                </div>
                <Button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || messagesLoading}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageCircle className="w-8 h-8 text-gray-400 dark:text-gray-500" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Select a conversation
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Choose a chat from the sidebar to start messaging
              </p>
              <Button onClick={() => setShowNewChatModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Start New Chat
              </Button>
            </div>
          </div>
        )}
      </div>

      <NewChatModal
        isOpen={showNewChatModal}
        onClose={() => setShowNewChatModal(false)}
        onConversationCreated={handleConversationCreated}
      />
    </div>
  );
}
