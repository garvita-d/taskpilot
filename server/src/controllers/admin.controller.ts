import { Response } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { User } from "../model/User";
import { AppError } from "../utils/AppError";
import { AuthRequest } from "../middleware/auth";

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional(),
  role: z.enum(["user", "admin"]).optional(),
});

const idParamSchema = z.object({
  id: z.string().refine((v) => isValidObjectId(v), "Invalid user id"),
});

const roleBodySchema = z.object({ role: z.enum(["user", "admin"]) });

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toDto(u: any) {
  return {
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    role: u.role,
    isEmailVerified: u.isEmailVerified,
    createdAt: u.createdAt,
  };
}

export async function listUsers(req: AuthRequest, res: Response) {
  const { page, limit, search, role } = listQuerySchema.parse(req.query);

  const filter: Record<string, unknown> = {};
  if (role) filter.role = role;
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    users: users.map(toDto),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
}

export async function updateUserRole(req: AuthRequest, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const { role } = roleBodySchema.parse(req.body);

  if (id === req.user!.id) {
    throw new AppError(400, "You cannot change your own role");
  }

  const user = await User.findByIdAndUpdate(
    id,
    { $set: { role } },
    { new: true },
  ).lean();
  if (!user) throw new AppError(404, "User not found");

  res.json({ user: toDto(user) });
}

export async function deleteUser(req: AuthRequest, res: Response) {
  const { id } = idParamSchema.parse(req.params);

  if (id === req.user!.id) {
    throw new AppError(400, "You cannot delete your own account here");
  }

  const user = await User.findByIdAndDelete(id);
  if (!user) throw new AppError(404, "User not found");

  res.status(204).send();
}
