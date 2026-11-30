import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";
import { Plan, Role, User } from "../model/User";

export interface AuthRequest extends Request {
  user?: { id: string; role: Role; isEmailVerified: boolean; plan: Plan };
}

export async function requireAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
) {
  const token = req.cookies?.token;
  if (!token) throw new AppError(401, "Not authenticated");

  let payload: { sub: string; role: Role; iat: number };
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as typeof payload;
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }

  const user = await User.findById(payload.sub).select(
    "role passwordChangedAt isEmailVerified plan",
  );
  if (!user) throw new AppError(401, "User no longer exists");

  if (
    user.passwordChangedAt &&
    payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)
  ) {
    throw new AppError(401, "Password was changed. Please log in again.");
  }

  // Use the role from the DB, not the token, so role changes apply immediately.
  req.user = {
    id: user.id,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    plan: user.plan,
  };
  next();
}
