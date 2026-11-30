"use client";

import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { api } from "@/lib/api";
import { ProjectsPanel } from "@/components/ProjectsPanel";

export default function DashboardPage() {
  const { user, ready } = useRequireAuth();
  const { refresh } = useAuth();
  const [notice, setNotice] = useState("");

  if (!ready || !user) return <p className="p-8 text-gray-500">Loading...</p>;

  async function resend() {
    try {
      await api("/auth/resend-verification", { method: "POST" });
      setNotice(
        "Verification email sent. Check your Express terminal for the [DEV] link.",
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to send");
    }
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl space-y-6 p-8">
        <h1 className="text-2xl font-semibold">Hello, {user.name}</h1>

        {!user.isEmailVerified && (
          <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm">
            <p>Your email is not verified yet.</p>
            <button
              onClick={resend}
              className="mt-2 text-indigo-600 hover:underline"
            >
              Resend verification email
            </button>
            <button
              onClick={refresh}
              className="ml-4 text-indigo-600 hover:underline"
            >
              I verified, refresh
            </button>
            {notice && <p className="mt-2 text-gray-600">{notice}</p>}
          </div>
        )}

        <div className="rounded-md border bg-white p-4 text-sm">
          <p>Email: {user.email}</p>
          <p>Role: {user.role}</p>
          <p>Plan: {user.plan}</p>
        </div>
        <ProjectsPanel />
      </main>
    </>
  );
}
