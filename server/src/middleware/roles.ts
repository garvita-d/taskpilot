import { NextFunction, Response } from "express";
import { AuthRequest } from "./auth";
import { Role } from "../model/User";
import { AppError } from "../utils/AppError";

// Middleware factory: a function that RETURNS a middleware.
// Usage: requireRole('admin') or requireRole('admin', 'moderator')
export function requireRole(...allowed: Role[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user) throw new AppError(401, "Not authenticated");
    if (!allowed.includes(req.user.role)) {
      throw new AppError(403, "You do not have permission to do this");
    }
    next();
  };
}

export function requireVerified(
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
) {
  if (!req.user) throw new AppError(401, "Not authenticated");
  if (!req.user.isEmailVerified) {
    throw new AppError(403, "Please verify your email first");
  }
  next();
}
