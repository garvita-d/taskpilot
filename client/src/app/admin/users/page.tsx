"use client";

import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { useDebounce } from "@/hooks/useDebounce";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { api } from "@/lib/api";
import type { Role } from "@/lib/types";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  isEmailVerified: boolean;
  createdAt: string;
}

interface ListResponse {
  users: AdminUser[];
  page: number;
  total: number;
  totalPages: number;
}

export default function AdminUsersPage() {
  const { user, ready } = useRequireAuth("admin");

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [roleFilter, setRoleFilter] = useState<"" | Role>("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    let cancelled = false; // ignore responses from outdated requests
    setLoading(true);

    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (roleFilter) params.set("role", roleFilter);

    api<ListResponse>(`/admin/users?${params}`)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setError("");
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Failed to load users");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ready, page, debouncedSearch, roleFilter, reloadKey]);

  async function changeRole(id: string, role: Role) {
    try {
      await api(`/admin/users/${id}/role`, { method: "PATCH", body: { role } });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role");
    }
  }

  async function remove(u: AdminUser) {
    if (!window.confirm(`Delete ${u.email}? This cannot be undone.`)) return;
    try {
      await api(`/admin/users/${u.id}`, { method: "DELETE" });
      if (data && data.users.length === 1 && page > 1) setPage((p) => p - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete user");
    }
  }

  if (!ready || !user) return <p className="p-8 text-gray-500">Loading...</p>;

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl space-y-4 p-8">
        <h1 className="text-2xl font-semibold">Users</h1>

        <div className="flex gap-3">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or email"
            className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          />
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as "" | Role);
              setPage(1);
            }}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All roles</option>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div
          className={`overflow-x-auto rounded-md border bg-white ${loading ? "opacity-60" : ""}`}
        >
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Verified</th>
                <th className="px-4 py-2">Role</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {data?.users.map((u) => {
                const isSelf = u.id === user.id;
                return (
                  <tr key={u.id} className="border-b last:border-0">
                    <td className="px-4 py-2">
                      {u.name}
                      {isSelf && " (you)"}
                    </td>
                    <td className="px-4 py-2">{u.email}</td>
                    <td className="px-4 py-2">
                      {u.isEmailVerified ? "Yes" : "No"}
                    </td>
                    <td className="px-4 py-2">
                      <select
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) =>
                          changeRole(u.id, e.target.value as Role)
                        }
                        className="rounded border border-gray-300 px-2 py-1 disabled:opacity-50"
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        onClick={() => remove(u)}
                        disabled={isSelf}
                        className="text-red-600 hover:underline disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
              {data && data.users.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-gray-500"
                  >
                    No users found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {data && (
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              Page {data.page} of {Math.max(data.totalPages, 1)} · {data.total}{" "}
              users
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => p - 1)}
                disabled={page <= 1}
                className="rounded-md border px-3 py-1.5 hover:bg-gray-100 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= data.totalPages}
                className="rounded-md border px-3 py-1.5 hover:bg-gray-100 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
cd ~/taskpilot