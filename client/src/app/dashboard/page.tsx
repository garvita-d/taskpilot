'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';

export default function DashboardPage() {
  const { user, loading, logout, refresh } = useAuth();
  const router = useRouter();
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading || !user) {
    return <p className="p-8 text-gray-500">Loading...</p>;
  }

  async function resend() {
    try {
      await api('/auth/resend-verification', { method: 'POST' });
      setNotice('Verification email sent. Check your terminal for the [DEV] link.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to send');
    }
  }

  async function onLogout() {
    await logout();
    router.replace('/login');
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Hello, {user.name}</h1>
        <button onClick={onLogout} className="rounded-md border px-3 py-1.5 text-sm hover:bg-gray-100">
          Log out
        </button>
      </header>

      {!user.isEmailVerified && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm">
          <p>Your email is not verified yet.</p>
          <button onClick={resend} className="mt-2 text-indigo-600 hover:underline">
            Resend verification email
          </button>
          <button onClick={refresh} className="ml-4 text-indigo-600 hover:underline">
            I verified, refresh
          </button>
          {notice && <p className="mt-2 text-gray-600">{notice}</p>}
        </div>
      )}

      <div className="rounded-md border bg-white p-4 text-sm">
        <p>Email: {user.email}</p>
        <p>Role: {user.role}</p>
      </div>
    </main>
  );
}
