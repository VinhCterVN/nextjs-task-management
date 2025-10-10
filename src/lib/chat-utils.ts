import { Conversation, Message, Staff } from './interfaces';

// Format time for display
export function formatMessageTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInMinutes < 1) {
    return 'Just now';
  } else if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`;
  } else if (diffInHours < 24) {
    return `${diffInHours}h ago`;
  } else if (diffInDays < 7) {
    return `${diffInDays}d ago`;
  } else {
    return date.toLocaleDateString();
  }
}

// Format time for message timestamp
export function formatMessageTimestamp(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const isYesterday =
    new Date(now.getTime() - 24 * 60 * 60 * 1000).toDateString() === date.toDateString();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (isYesterday) {
    return `Yesterday ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } else {
    return date.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}

export function getConversationDisplayName(
  conversation: Conversation,
  currentStaffId: number
): string {
  if (conversation.name) {
    return conversation.name;
  }

  if (conversation.type === 'direct') {
    const otherParticipant = conversation.participants.find((p) => p.staffId !== currentStaffId);
    return otherParticipant?.staff.name || 'Unknown User';
  }

  if (conversation.type === 'team' && conversation.team) {
    return conversation.team.name;
  }

  if (conversation.type === 'project' && conversation.project) {
    return conversation.project.name;
  }

  return 'Unknown Conversation';
}

export function getConversationAvatar(
  conversation: Conversation,
  currentStaffId: number
): string | null {
  if (conversation.type === 'direct') {
    const otherParticipant = conversation.participants.find((p) => p.staffId !== currentStaffId);
    return otherParticipant?.staff.imageUrl || null;
  }
  // For team and project chats, we'll use a default avatar
  return null;
}

// Sort conversations by last activity
export function sortConversationsByActivity(conversations: Conversation[]): Conversation[] {
  return conversations.sort((a, b) => {
    const aTime = a.lastMessage?.createdAt || a.updatedAt;
    const bTime = b.lastMessage?.createdAt || b.updatedAt;
    return new Date(bTime).getTime() - new Date(aTime).getTime();
  });
}

export function filterConversations(
  conversations: Conversation[],
  searchQuery: string,
  currentStaffId: number
): Conversation[] {
  if (!searchQuery.trim()) {
    return conversations;
  }

  const query = searchQuery.toLowerCase();
  return conversations.filter((conversation) => {
    const displayName = getConversationDisplayName(conversation, currentStaffId).toLowerCase();
    const lastMessage = conversation.lastMessage?.content.toLowerCase() || '';

    return displayName.includes(query) || lastMessage.includes(query);
  });
}

export function getConversationTypeIcon(type: 'direct' | 'team' | 'project'): string {
  switch (type) {
    case 'direct':
      return '👤';
    case 'team':
      return '👥';
    case 'project':
      return '📁';
    default:
      return '💬';
  }
}

export function validateMessageContent(content: string): { isValid: boolean; error?: string } {
  if (!content || !content.trim()) {
    return { isValid: false, error: 'Message cannot be empty' };
  }

  if (content.length > 2000) {
    return { isValid: false, error: 'Message is too long (max 2000 characters)' };
  }

  return { isValid: true };
}

// Format message for display
export function formatMessageForDisplay(message: Message): string {
  // In a real app, this might handle markdown, links, mentions, etc.
  return message.content;
}

// Check if message is from current user
export function isMessageFromCurrentUser(message: Message, currentStaffId: number): boolean {
  return message.senderId === currentStaffId;
}

export function createConversationSummary(
  conversation: Conversation,
  currentStaffId: number
): string {
  const displayName = getConversationDisplayName(conversation, currentStaffId);
  const lastMessage = conversation.lastMessage;

  if (!lastMessage) {
    return `New conversation with ${displayName}`;
  }

  const senderName = lastMessage.sender?.name || 'Someone';
  const isFromCurrentUser = lastMessage.sender.id === currentStaffId;

  if (isFromCurrentUser) {
    return `You: ${lastMessage.content}`;
  } else {
    return `${senderName}: ${lastMessage.content}`;
  }
}

export function getOtherParticipants(conversation: Conversation, currentStaffId: number): Staff[] {
  return conversation.participants.filter((p) => p.staffId !== currentStaffId).map((p) => p.staff);
}

export function canSendMessages(conversation: Conversation, currentStaffId: number): boolean {
  const isParticipant = conversation.participants.some((p) => p.staffId === currentStaffId);
  return isParticipant;
}

export function getConversationMetadata(conversation: Conversation, currentStaffId: number) {
  const displayName = getConversationDisplayName(conversation, currentStaffId);
  const avatar = getConversationAvatar(conversation, currentStaffId);
  const lastMessageTime = conversation.lastMessage?.createdAt || conversation.updatedAt;

  return {
    displayName,
    avatar,
    lastMessageTime: formatMessageTime(lastMessageTime),
    type: conversation.type,
    participantCount: conversation.participants.length,
  };
}
