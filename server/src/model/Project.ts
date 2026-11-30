import { Schema, Types, model } from "mongoose";

export interface IProject {
  owner: Types.ObjectId;
  name: string;
  description: string;
  status: "active" | "archived";
}

const projectSchema = new Schema<IProject>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: "", trim: true, maxlength: 500 },
    status: { type: String, enum: ["active", "archived"], default: "active" },
  },
  { timestamps: true },
);

// Every query is "my projects, newest first", so index exactly that.
projectSchema.index({ owner: 1, createdAt: -1 });

export const Project = model<IProject>("Project", projectSchema);
