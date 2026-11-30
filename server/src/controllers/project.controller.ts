import { Response } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { Project } from "../model/Project";
import { PROJECT_LIMITS } from "../config/plans";
import { AppError } from "../utils/AppError";
import { AuthRequest } from "../middleware/auth";

const fields = {
  name: z.string().trim().min(1, "Name is required").max(80),
  description: z.string().trim().max(500),
  status: z.enum(["active", "archived"]),
};

const createSchema = z.object({
  name: fields.name,
  description: fields.description.optional(),
});

const updateSchema = z
  .object(fields)
  .partial()
  .refine(
    (o) => Object.keys(o).length > 0,
    "Provide at least one field to update",
  );

const idParamSchema = z.object({
  id: z.string().refine((v) => isValidObjectId(v), "Invalid project id"),
});

function toDto(p: any) {
  return {
    id: p._id.toString(),
    name: p.name,
    description: p.description,
    status: p.status,
    createdAt: p.createdAt,
  };
}

export async function listProjects(req: AuthRequest, res: Response) {
  const owner = req.user!.id;
  const projects = await Project.find({ owner })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({
    projects: projects.map(toDto),
    usage: { used: projects.length, limit: PROJECT_LIMITS[req.user!.plan] },
  });
}

export async function createProject(req: AuthRequest, res: Response) {
  const data = createSchema.parse(req.body);
  const owner = req.user!.id;

  const limit = PROJECT_LIMITS[req.user!.plan];
  if (limit !== null) {
    const used = await Project.countDocuments({ owner });
    if (used >= limit) {
      throw new AppError(
        403,
        `Free plan is limited to ${limit} projects. Upgrade to Pro for unlimited projects.`,
      );
    }
  }

  const project = await Project.create({ ...data, owner });
  res.status(201).json({ project: toDto(project) });
}

export async function updateProject(req: AuthRequest, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const data = updateSchema.parse(req.body);

  // The owner is part of the filter: this is the ownership check.
  const project = await Project.findOneAndUpdate(
    { _id: id, owner: req.user!.id },
    { $set: data },
    { returnDocument: "after" },
  ).lean();

  if (!project) throw new AppError(404, "Project not found");
  res.json({ project: toDto(project) });
}

export async function deleteProject(req: AuthRequest, res: Response) {
  const { id } = idParamSchema.parse(req.params);

  const project = await Project.findOneAndDelete({
    _id: id,
    owner: req.user!.id,
  });
  if (!project) throw new AppError(404, "Project not found");

  res.status(204).send();
}
