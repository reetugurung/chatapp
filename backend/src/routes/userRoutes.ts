import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { AuthRequest, authorizeSelfOrAdmin, protect } from "../middleware/auth";

const router = Router();

const signToken = (id: string, name: string, role: "user" | "admin") =>
  jwt.sign({ id, name, role }, process.env.JWT_SECRET as string, {
    expiresIn: "7d",
  });

// POST /api/users/register
router.post("/register", async (req, res: Response) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role === "admin" ? "admin" : "user",
    });

    const token = signToken(user.id, user.name, user.role);
    return res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    return res.status(500).json({ message: "Registration failed", error });
  }
});

// POST /api/users/login
router.post("/login", async (req, res: Response) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() });
    if (!user || !(await bcrypt.compare(password || "", user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = signToken(user.id, user.name, user.role);
    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    return res.status(500).json({ message: "Login failed", error });
  }
});

// GET /api/users (authenticated)
router.get("/", protect, async (_req, res: Response) => {
  const users = await User.find().select("-password").sort({ createdAt: -1 });
  return res.json(users);
});

// GET /api/users/:id
router.get("/:id", protect, authorizeSelfOrAdmin, async (req, res: Response) => {
  const user = await User.findById(req.params.id).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json(user);
});

// PUT /api/users/:id
router.put("/:id", protect, authorizeSelfOrAdmin, async (req: AuthRequest, res: Response) => {
  const updates: { name?: string; role?: "user" | "admin" } = {};
  if (req.body.name) updates.name = req.body.name;
  if (req.body.role && req.user?.role === "admin") updates.role = req.body.role;

  const user = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).select("-password");

  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json(user);
});

// DELETE /api/users/:id
router.delete("/:id", protect, authorizeSelfOrAdmin, async (req, res: Response) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json({ message: "User deleted" });
});

export default router;