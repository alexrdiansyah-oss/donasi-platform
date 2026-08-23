"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminNav } from "@/components/AdminNav";
import { api, formatRupiah } from "@/lib/api";

type User = {
  id: string;
  username: string;
  email: string;
  displayName: string;
  isSuspended: boolean;
  isVerified: boolean;
  createdAt: string;
  wallet: { balance: number } | null;
  donationPages: { currentAmount: number }[];
};

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.push("/login");
      return;
    }
    loadUsers();
  }, [router]);

  function loadUsers(q?: string) {
    setLoading(true);
    api
      .adminUsers(q)
      .then(setUsers)
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    loadUsers(query);
  }

  async function toggleSuspend(user: User) {
    setBusyId(user.id);
    try {
      await api.adminSuspendUser(user.id, !user.isSuspended);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isSuspended: !u.isSuspended } : u))
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="min-h-screen">
      <AdminNav />
      <div className="mx-auto max-w-5xl px-5 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-2xl font-bold text-ink">Kreator</h1>
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari username, nama, atau email..."
              className="input-field w-64"
            />
            <button type="submit" className="btn-secondary !px-4 !py-2 text-sm">
              Cari
            </button>
          </form>
        </div>

        {loading ? (
          <p className="mt-8 font-mono text-sm text-ink-soft">Memuat...</p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line/60 text-left text-ink-soft">
                  <th className="py-3 pr-4 font-medium">Kreator</th>
                  <th className="py-3 pr-4 font-medium">Saldo</th>
                  <th className="py-3 pr-4 font-medium">Total terkumpul</th>
                  <th className="py-3 pr-4 font-medium">Status</th>
                  <th className="py-3 pr-4 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-line/30">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-ink">{u.displayName}</p>
                      <p className="text-xs text-ink-soft">
                        @{u.username} · {u.email}
                      </p>
                    </td>
                    <td className="py-3 pr-4 font-mono text-ink">{formatRupiah(u.wallet?.balance ?? 0)}</td>
                    <td className="py-3 pr-4 font-mono text-ink">
                      {formatRupiah(u.donationPages[0]?.currentAmount ?? 0)}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          u.isSuspended ? "bg-stamp/10 text-stamp-dark" : "bg-cash-light text-cash"
                        }`}
                      >
                        {u.isSuspended ? "Ditangguhkan" : "Aktif"}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        onClick={() => toggleSuspend(u)}
                        disabled={busyId === u.id}
                        className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                          u.isSuspended
                            ? "border-cash text-cash hover:bg-cash hover:text-paper"
                            : "border-stamp text-stamp hover:bg-stamp hover:text-paper"
                        }`}
                      >
                        {u.isSuspended ? "Aktifkan kembali" : "Tangguhkan"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 && (
              <p className="mt-6 text-center text-sm text-ink-soft">Tidak ada kreator ditemukan.</p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
