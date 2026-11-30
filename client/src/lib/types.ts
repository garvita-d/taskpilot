export type Role = "user" | "admin";
export type Plan = "free" | "pro";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  plan?: Plan;
  isEmailVerified?: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: "active" | "archived";
  createdAt: string;
}
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isEmailVerified?: boolean;
}
