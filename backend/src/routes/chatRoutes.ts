import { Router, Response } from "express";
import { Message } from "../models/Message";
import { User } from "../models/User";
import { protect } from "../middleware/auth";

const router = Router();

// GET /api/chat/messages
router.get("/messages", protect, async (_req, res: Response) => {
  const messages = await Message.find().sort({ createdAt: 1 }).limit(200);
  return res.json(messages);
});

// GET /api/chat/stats
router.get("/stats", protect, async (_req, res: Response) => {
  const [totalChats, totalUsers] = await Promise.all([
    Message.countDocuments(),
    User.countDocuments(),
  ]);
  return res.json({ totalChats, totalUsers });
});

export default router;