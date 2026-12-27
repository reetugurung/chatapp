import type { AuthUser, ChatMessage, ChatStats } from "../types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

interface AuthResponse {
  token: string;
  user: AuthUser;
}

async function request<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>("/api/users/login", undefined, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>("/api/users/register", undefined, {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
};

export const chatApi = {
  getMessages: (token: string) => request<ChatMessage[]>("/api/chat/messages", token),
  getStats: (token: string) => request<ChatStats>("/api/chat/stats", token),
};