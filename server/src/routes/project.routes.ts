import { Router } from "express";
import {
  createProject,
  deleteProject,
  listProjects,
  updateProject,
} from "../controllers/project.controller";
import { requireAuth } from "../middleware/auth";
import { requireVerified } from "../middleware/roles";

const router = Router();

router.use(requireAuth);

router.get("/", listProjects); // unverified users can still read
router.post("/", requireVerified, createProject); // writes need a verified email
router.patch("/:id", requireVerified, updateProject);
router.delete("/:id", requireVerified, deleteProject);

export default router;
