"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import type { Project } from "@/lib/types";

interface ListResponse {
  projects: Project[];
  usage: { used: number; limit: number | null };
}

export function ProjectsPanel() {
  const { user } = useAuth();
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api<ListResponse>("/projects"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const verified = !!user?.isEmailVerified;
  const atLimit =
    !!data && data.usage.limit !== null && data.usage.used >= data.usage.limit;

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api("/projects", { method: "POST", body: { name, description } });
      setName("");
      setDescription("");
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors.length)
        setError(err.fieldErrors[0].message);
      else
        setError(
          err instanceof Error ? err.message : "Failed to create project",
        );
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleStatus(p: Project) {
    try {
      await api(`/projects/${p.id}`, {
        method: "PATCH",
        body: { status: p.status === "active" ? "archived" : "active" },
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update project");
    }
  }

  async function remove(p: Project) {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await api(`/projects/${p.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete project");
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Projects</h2>
        {data && (
          <span className="text-sm text-gray-600">
            {data.usage.limit === null
              ? `${data.usage.used} projects (Pro: unlimited)`
              : `${data.usage.used} / ${data.usage.limit} used (Free plan)`}
          </span>
        )}
      </div>

      <form
        onSubmit={onCreate}
        className="space-y-3 rounded-md border bg-white p-4"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Project name"
          required
          disabled={!verified || atLimit}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optional)"
          disabled={!verified || atLimit}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
        />
        <div className="flex items-center gap-3">
          <button
            disabled={submitting || !verified || atLimit}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? "Adding..." : "Add project"}
          </button>
          {!verified && (
            <span className="text-sm text-amber-700">
              Verify your email to create projects.
            </span>
          )}
          {verified && atLimit && (
            <span className="text-sm text-amber-700">
              Free plan limit reached. Upgrade to Pro (coming in Phase 6).
            </span>
          )}
        </div>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {loading && <p className="text-sm text-gray-500">Loading projects...</p>}

      {data && data.projects.length === 0 && (
        <p className="rounded-md border border-dashed bg-white p-6 text-center text-sm text-gray-500">
          No projects yet. Create your first one above.
        </p>
      )}

      <ul className="space-y-2">
        {data?.projects.map((p) => (
          <li
            key={p.id}
            className="flex items-start justify-between rounded-md border bg-white p-4"
          >
            <div>
              <p
                className={`font-medium ${p.status === "archived" ? "text-gray-400 line-through" : ""}`}
              >
                {p.name}
              </p>
              {p.description && (
                <p className="text-sm text-gray-600">{p.description}</p>
              )}
              <p className="mt-1 text-xs text-gray-400">
                {p.status} · created{" "}
                {new Date(p.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex gap-3 text-sm">
              <button
                onClick={() => toggleStatus(p)}
                className="text-indigo-600 hover:underline"
              >
                {p.status === "active" ? "Archive" : "Restore"}
              </button>
              <button
                onClick={() => remove(p)}
                className="text-red-600 hover:underline"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
