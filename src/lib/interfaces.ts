export interface Note {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

// Chat interfaces
export interface Message {
  id: number;
  content: string;
  createdAt: string;
  senderId: number;
  conversationId: number;
  sender?: Staff;
}

export interface Conversation {
  id: number;
  type: 'direct' | 'team' | 'project';
  name?: string;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
  participants: StaffOnConversation[];
  teamId?: number;
  projectId?: number;
  team?: Team;
  project?: Project;
  lastMessage?: {
    id: number;
    content: string;
    createdAt: string;
    sender: Staff;
  };
}

export interface StaffOnConversation {
  id: number;
  staffId: number;
  conversationId: number;
  joinedAt: string;
  staff: Staff;
  conversation: Conversation;
}

export interface Staff {
  id: number;
  userId: string;
  name: string;
  email: string;
  imageUrl?: string;
  role: 'admin' | 'manager' | 'employee';
  createdAt: string;
  updatedAt: string;
}

export interface Team {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  startDate: string;
  endDate?: string;
  createdAt: string;
  updatedAt: string;
}

// Chat request/response types
export interface CreateConversationRequest {
  type: 'direct' | 'team' | 'project';
  participantIds: number[];
  name?: string;
  teamId?: number;
  projectId?: number;
}

export interface SendMessageRequest {
  content: string;
  conversationId: number;
}

export interface ChatListResponse {
  conversations: Conversation[];
  total: number;
}

export interface MessageListResponse {
  messages: Message[];
  total: number;
  hasMore: boolean;
}
