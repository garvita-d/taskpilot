"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { AuthCard } from "@/components/AuthCard";
import { FormField } from "@/components/FormField";
import { api, ApiError } from "@/lib/api";

export default function ResetPasswordClient() {
  const token = useSearchParams().get("token");
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) return setError("Passwords do not match");

    setSubmitting(true);
    try {
      await api("/auth/reset-password", {
        method: "POST",
        body: { token, password },
      });
      setDone(true);
      setTimeout(() => router.replace("/login"), 1500);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors.length)
        setError(err.fieldErrors[0].message);
      else
        setError(
          err instanceof ApiError
            ? err.message
            : "Network error. Please try again.",
        );
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <AuthCard title="Reset password">
        <p className="text-sm text-red-600">This link is missing its token.</p>
        <Link
          href="/forgot-password"
          className="text-sm text-indigo-600 hover:underline"
        >
          Request a new link
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password">
      {done ? (
        <p className="text-sm text-green-700">
          Password updated. Redirecting to login...
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <FormField
            label="New password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <FormField
            label="Confirm password"
            name="confirm"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            disabled={submitting}
            className="w-full rounded-md bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Reset password"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
