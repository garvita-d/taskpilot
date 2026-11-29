import { Router } from "express";
import {
  forgotPassword,
  login,
  logout,
  me,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth";
import { authLimiter, emailLimiter } from "../middleware/rateLimit";
import { requireVerified } from "../middleware/roles";

const router = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

router.post("/verify-email", verifyEmail);
router.post(
  "/resend-verification",
  emailLimiter,
  requireAuth,
  resendVerification,
);
router.post("/forgot-password", emailLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);
router.get("/verified-only", requireAuth, requireVerified, (_req, res) =>
  res.json({ ok: true }),
);

export default router;
