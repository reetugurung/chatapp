import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthProvider, useAuth } from "./context/authContext";
import { chatApi } from "./services/api";
import { connectSocket, disconnectSocket } from "./socket";
import type { ChatMessage, ChatStats, UserJoinedEvent } from "./types";

type FeedItem =
  | { kind: "message"; data: ChatMessage }
  | { kind: "join"; id: string; data: UserJoinedEvent };

function AuthCard() {
  const { login, register, loading, error } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === "login") {
      await login(email, password);
    } else {
      await register(name, email, password);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
        <div className="flex gap-2 mb-6 rounded-lg bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition ${
              mode === "login" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition ${
              mode === "register" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                placeholder="Your name"
              />
            </div>
          )}
          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-sm text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}

function ChatRoom() {
  const { user, token, logout } = useAuth();
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [stats, setStats] = useState<ChatStats>({ totalChats: 0, totalUsers: 0 });
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const socketRef = useRef<ReturnType<typeof connectSocket> | null>(null);

  useEffect(() => {
    if (!token) return;

    let active = true;

    Promise.all([chatApi.getMessages(token), chatApi.getStats(token)])
      .then(([history, initialStats]) => {
        if (!active) return;
        setFeed(history.map((msg) => ({ kind: "message", data: msg })));
        setStats(initialStats);
      })
      .catch(console.error);

    const socket = connectSocket(token);
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("message", (msg: ChatMessage) => {
      setFeed((prev) => {
        if (prev.some((item) => item.kind === "message" && item.data._id === msg._id)) {
          return prev;
        }
        return [...prev, { kind: "message", data: msg }];
      });
    });

    socket.on("user_joined", (payload: UserJoinedEvent) => {
      setFeed((prev) => [
        ...prev,
        { kind: "join", id: `${payload.userId}-${payload.joinedAt}`, data: payload },
      ]);
    });

    socket.on("stats_updated", (nextStats: ChatStats) => {
      setStats(nextStats);
    });

    return () => {
      active = false;
      socket.off("connect");
      socket.off("disconnect");
      socket.off("message");
      socket.off("user_joined");
      socket.off("stats_updated");
      disconnectSocket();
    };
  }, [token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [feed]);

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !socketRef.current) return;

    socketRef.current.emit("message", { content: trimmed });
    setInput("");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header + Counters */}
      <header className="border-b border-slate-800 bg-slate-900 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              connected ? "bg-emerald-400" : "bg-amber-400"
            }`}
          />
          <div>
            <h1 className="text-base font-semibold">Live Chat Room</h1>
            <p className="text-xs text-slate-400">
              Signed in as {user?.name} ({user?.role})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-1.5 text-right">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Total Chats</div>
            <div className="text-sm font-semibold tabular-nums text-indigo-400">
              {stats.totalChats}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-1.5 text-right">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Total Users</div>
            <div className="text-sm font-semibold tabular-nums text-emerald-400">
              {stats.totalUsers}
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Message List */}
      <main className="flex-1 overflow-y-auto px-4 py-6 max-w-4xl w-full mx-auto space-y-3">
        {feed.map((item) => {
          if (item.kind === "join") {
            return (
              <div
                key={item.id}
                className="text-center text-xs text-slate-400 py-1"
              >
                <span className="rounded-full bg-slate-900 border border-slate-800 px-3 py-1">
                  {item.data.name} joined the chat
                </span>
              </div>
            );
          }

          const msg = item.data;
          const isMine = msg.sender === user?.id;

          return (
            <div
              key={msg._id}
              className={`flex flex-col max-w-lg ${
                isMine ? "ml-auto items-end" : "mr-auto items-start"
              }`}
            >
              <span className="text-[11px] text-slate-400 mb-1 px-1">
                {msg.senderName}
              </span>
              <div
                className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isMine
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-900 border border-slate-800 text-slate-100"
                }`}
              >
                {msg.content}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </main>

      {/* Input Box */}
      <form
        onSubmit={handleSend}
        className="border-t border-slate-800 bg-slate-900 px-4 py-3"
      >
        <div className="max-w-4xl mx-auto flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!connected || !input.trim()}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}

function AppShell() {
  const { token } = useAuth();
  return token ? <ChatRoom /> : <AuthCard />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}