"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminNav } from "@/components/AdminNav";
import { api, formatRupiah } from "@/lib/api";

type Withdrawal = {
  id: string;
  amount: number;
  status: string;
  createdAt: string;
  bankAccountSnapshot: { bankName: string; accountNumber: string };
  user: { username: string; displayName: string };
};

const STATUS_LABEL: Record<string, string> = {
  REQUESTED: "Menunggu",
  PROCESSING: "Diproses",
  COMPLETED: "Selesai",
  REJECTED: "Ditolak",
};

const FILTERS = [
  { value: "REQUESTED", label: "Menunggu" },
  { value: "", label: "Semua" },
];

export default function AdminWithdrawalsPage() {
  const router = useRouter();
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [filter, setFilter] = useState("REQUESTED");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.push("/login");
      return;
    }
    load();
  }, [router, filter]);

  function load() {
    setLoading(true);
    api
      .adminWithdrawals(filter || undefined)
      .then(setWithdrawals)
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }

  async function handleApprove(id: string) {
    setBusyId(id);
    try {
      await api.adminApproveWithdrawal(id);
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(id: string) {
    setBusyId(id);
    try {
      await api.adminRejectWithdrawal(id);
      load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="min-h-screen">
      <AdminNav />
      <div className="mx-auto max-w-5xl px-5 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-2xl font-bold text-ink">Penarikan dana</h1>
          <div className="flex gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`rounded-sm px-3 py-2 text-sm font-medium transition-colors ${
                  filter === f.value ? "bg-ink text-paper" : "border border-line text-ink-soft hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="mt-8 font-mono text-sm text-ink-soft">Memuat...</p>
        ) : (
          <div className="mt-6 space-y-3">
            {withdrawals.length === 0 && (
              <div className="receipt-card p-6 text-center text-sm text-ink-soft">
                Tidak ada permintaan penarikan di filter ini.
              </div>
            )}
            {withdrawals.map((w) => (
              <div key={w.id} className="receipt-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-sm font-semibold text-ink">{w.user.displayName}</p>
                    <p className="text-xs text-ink-soft">@{w.user.username}</p>
                    <p className="mt-2 font-mono text-lg font-semibold text-ink">{formatRupiah(w.amount)}</p>
                    <p className="mt-1 font-mono text-xs text-ink-soft">
                      {w.bankAccountSnapshot.bankName} · {w.bankAccountSnapshot.accountNumber}
                    </p>
                    <p className="mt-1 text-xs text-ink-soft">
                      Diajukan {new Date(w.createdAt).toLocaleString("id-ID")}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        w.status === "COMPLETED"
                          ? "bg-cash-light text-cash"
                          : w.status === "REJECTED"
                          ? "bg-stamp/10 text-stamp-dark"
                          : "bg-paper-dim text-ink-soft"
                      }`}
                    >
                      {STATUS_LABEL[w.status]}
                    </span>

                    {w.status === "REQUESTED" && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleReject(w.id)}
                          disabled={busyId === w.id}
                          className="rounded-sm border border-stamp px-3 py-1.5 text-xs font-medium text-stamp hover:bg-stamp hover:text-paper disabled:opacity-50"
                        >
                          Tolak
                        </button>
                        <button
                          onClick={() => handleApprove(w.id)}
                          disabled={busyId === w.id}
                          className="rounded-sm bg-cash px-3 py-1.5 text-xs font-medium text-paper hover:bg-cash/90 disabled:opacity-50"
                        >
                          {busyId === w.id ? "Memproses..." : "Tandai selesai"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
