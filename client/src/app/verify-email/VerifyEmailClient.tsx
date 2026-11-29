"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AuthCard } from "@/components/AuthCard";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";

export default function VerifyEmailClient() {
  const token = useSearchParams().get("token");
  const { refresh } = useAuth();
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  async function verify() {
    setStatus("loading");
    try {
      await api("/auth/verify-email", { method: "POST", body: { token } });
      await refresh(); // if logged in, the dashboard banner disappears
      setStatus("success");
    } catch (err) {
      setMessage(
        err instanceof ApiError
          ? err.message
          : "Network error. Please try again.",
      );
      setStatus("error");
    }
  }

  return (
    <AuthCard title="Verify your email">
      {!token && (
        <p className="text-sm text-red-600">This link is missing its token.</p>
      )}

      {token && status !== "success" && (
        <>
          <p className="text-sm text-gray-600">
            Click below to confirm this is your email address.
          </p>
          <button
            onClick={verify}
            disabled={status === "loading"}
            className="w-full rounded-md bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {status === "loading" ? "Verifying..." : "Verify my email"}
          </button>
          {status === "error" && (
            <p className="text-sm text-red-600">{message}</p>
          )}
        </>
      )}

      {status === "success" && (
        <p className="text-sm text-green-700">Email verified!</p>
      )}

      <Link
        href="/dashboard"
        className="block text-center text-sm text-indigo-600 hover:underline"
      >
        Go to dashboard
      </Link>
    </AuthCard>
  );
}
