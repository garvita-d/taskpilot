import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { User, Plan } from "../model/User";
import { AppError } from "../utils/AppError";
import { env } from "../config/env";
import { AuthRequest } from "../middleware/auth";
import { generateToken, hashToken } from "../utils/token";
import { sendEmail } from "../utils/email";

const registerSchema = z.object({
  name: z.string().min(2).max(50),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function setAuthCookie(res: Response, userId: string, role: string) {
  const token = jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
    expiresIn: "1d",
  });
  res.cookie("token", token, {
    httpOnly: true, // JS in the browser cannot read it
    secure: env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax", // basic CSRF protection
    maxAge: 24 * 60 * 60 * 1000,
  });
}

async function sendVerificationEmail(user: {
  id: string;
  name: string;
  email: string;
}) {
  const { raw, hash } = generateToken();

  await User.updateOne(
    { _id: user.id },
    {
      $set: {
        emailVerificationTokenHash: hash,
        emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
      },
    },
  );

  const link = `${env.CLIENT_URL}/verify-email?token=${raw}`;
  await sendEmail({
    to: user.email,
    subject: "Verify your TaskPilot email",
    html: `<p>Hi ${user.name},</p>
           <p>Please verify your email by clicking the link below. It expires in 24 hours.</p>
           <p><a href="${link}">Verify email</a></p>`,
    devLink: link,
  });
}

export async function register(req: Request, res: Response) {
  const { name, email, password } = registerSchema.parse(req.body);

  const exists = await User.findOne({ email });
  if (exists) throw new AppError(409, "Email already registered");

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  try {
    await sendVerificationEmail({
      id: user.id,
      name: user.name,
      email: user.email,
    });
  } catch (err) {
    console.error("Failed to send verification email", err);
  }
  setAuthCookie(res, user.id, user.role);
  res.status(201).json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}

export async function login(req: Request, res: Response) {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email }).select("+passwordHash");
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!user || !valid) throw new AppError(401, "Invalid email or password");

  setAuthCookie(res, user.id, user.role);
  res.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}

export function logout(_req: Request, res: Response) {
  res.clearCookie("token");
  res.json({ message: "Logged out" });
}

export async function me(req: AuthRequest, res: Response) {
  const user = await User.findById(req.user!.id);
  if (!user) throw new AppError(404, "User not found");
  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      plan: user.plan,
    },
  });
}

const verifySchema = z.object({ token: z.string().min(1) });
const forgotSchema = z.object({ email: z.string().email() });
const resetSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function verifyEmail(req: Request, res: Response) {
  const { token } = verifySchema.parse(req.body);

  // One atomic operation: find a valid, unexpired token AND consume it.
  const user = await User.findOneAndUpdate(
    {
      emailVerificationTokenHash: hashToken(token),
      emailVerificationExpires: { $gt: new Date() },
    },
    {
      $set: { isEmailVerified: true },
      $unset: { emailVerificationTokenHash: "", emailVerificationExpires: "" },
    },
  );

  if (!user) throw new AppError(400, "Invalid or expired verification link");
  res.json({ message: "Email verified successfully" });
}

export async function resendVerification(req: AuthRequest, res: Response) {
  const user = await User.findById(req.user!.id);
  if (!user) throw new AppError(404, "User not found");
  if (user.isEmailVerified)
    throw new AppError(400, "Email is already verified");

  await sendVerificationEmail({
    id: user.id,
    name: user.name,
    email: user.email,
  });
  res.json({ message: "Verification email sent" });
}

export async function forgotPassword(req: Request, res: Response) {
  const { email } = forgotSchema.parse(req.body);
  const user = await User.findOne({ email });

  if (user) {
    const { raw, hash } = generateToken();
    await User.updateOne(
      { _id: user.id },
      {
        $set: {
          passwordResetTokenHash: hash,
          passwordResetExpires: new Date(Date.now() + 15 * 60 * 1000), // 15 min
        },
      },
    );

    const link = `${env.CLIENT_URL}/reset-password?token=${raw}`;
    try {
      await sendEmail({
        to: user.email,
        subject: "Reset your TaskPilot password",
        html: `<p>Hi ${user.name},</p>
               <p>Click below to reset your password. This link expires in 15 minutes.</p>
               <p><a href="${link}">Reset password</a></p>
               <p>If you didn't request this, you can ignore this email.</p>`,
        devLink: link,
      });
    } catch (err) {
      console.error("Failed to send reset email", err);
    }
  }

  // Same response whether or not the email exists (prevents user enumeration).
  res.json({
    message: "If that email is registered, a reset link has been sent",
  });
}

export async function resetPassword(req: Request, res: Response) {
  const { token, password } = resetSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.findOneAndUpdate(
    {
      passwordResetTokenHash: hashToken(token),
      passwordResetExpires: { $gt: new Date() },
    },
    {
      $set: { passwordHash, passwordChangedAt: new Date() },
      $unset: { passwordResetTokenHash: "", passwordResetExpires: "" },
    },
  );

  if (!user) throw new AppError(400, "Invalid or expired reset link");
  res.json({
    message: "Password updated. Please log in with your new password.",
  });
}
