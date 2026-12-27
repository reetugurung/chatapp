import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { Message } from "../models/Message";
import { User } from "../models/User";

interface SocketUser {
  id: string;
  name: string;
  role: "user" | "admin";
}

export const initSocket = (io: Server) => {
  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error("Authentication token required"));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as SocketUser;
      socket.data.user = decoded;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", async (socket: Socket) => {
    const user = socket.data.user as SocketUser;

    const emitStats = async () => {
      const [totalChats, totalUsers] = await Promise.all([
        Message.countDocuments(),
        User.countDocuments(),
      ]);
      io.emit("stats_updated", { totalChats, totalUsers });
    };

    // Announce join to connected clients & refresh counters
    io.emit("user_joined", {
      userId: user.id,
      name: user.name,
      joinedAt: new Date().toISOString(),
    });
    await emitStats();

    // Receive chat message, persist in MongoDB, broadcast to all
    socket.on("message", async (payload: { content?: string }) => {
      const content = payload?.content?.trim();
      if (!content) return;

      const saved = await Message.create({
        sender: user.id,
        senderName: user.name,
        content,
      });

      io.emit("message", {
        _id: saved._id,
        sender: saved.sender,
        senderName: saved.senderName,
        content: saved.content,
        createdAt: saved.createdAt,
      });

      await emitStats();
    });

    socket.on("disconnect", () => {
      io.emit("user_left", { userId: user.id, name: user.name });
    });
  });
};