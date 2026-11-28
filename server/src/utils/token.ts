import crypto from "crypto";

export function hashToken(raw: string) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function generateToken() {
  const raw = crypto.randomBytes(32).toString("hex"); // 64 hex chars
  return { raw, hash: hashToken(raw) };
}
