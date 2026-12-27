export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
}

export interface ChatMessage {
  _id: string;
  sender: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export interface UserJoinedEvent {
  userId: string;
  name: string;
  joinedAt: string;
}

export interface ChatStats {
  totalChats: number;
  totalUsers: number;
}