import { Router } from "express";
import {
  deleteUser,
  listUsers,
  updateUserRole,
} from "../controllers/admin.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";

const router = Router();

// Applies to EVERY route below. One line protects the whole router.
router.use(requireAuth, requireRole("admin"));

router.get("/users", listUsers);
router.patch("/users/:id/role", updateUserRole);
router.delete("/users/:id", deleteUser);

export default router;
