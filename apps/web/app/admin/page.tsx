"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminNav } from "@/components/AdminNav";
import { api, formatRupiah } from "@/lib/api";

type Summary = {
  totalCreators: number;
  activeCreators: number;
  totalDonationAmount: number;
  totalDonationCount: number;
  pendingWithdrawals: number;
};

export default function AdminHomePage() {
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.push("/login");
      return;
    }
    api
      .me()
      .then((me) => {
        if (me.role !== "ADMIN") {
          router.push("/dashboard");
          return;
        }
        return api.adminSummary().then(setSummary);
      })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="font-mono text-sm text-ink-soft">Memuat...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <AdminNav />
      <div className="mx-auto max-w-5xl px-5 py-8">
        <h1 className="font-display text-2xl font-bold text-ink">Ringkasan platform</h1>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total kreator" value={String(summary?.totalCreators ?? 0)} />
          <StatCard label="Kreator aktif" value={String(summary?.activeCreators ?? 0)} />
          <StatCard
            label="Total donasi terkumpul"
            value={formatRupiah(summary?.totalDonationAmount ?? 0)}
          />
          <StatCard
            label="Penarikan menunggu"
            value={String(summary?.pendingWithdrawals ?? 0)}
            accent={Boolean(summary?.pendingWithdrawals)}
          />
        </div>

        {Boolean(summary?.pendingWithdrawals) && (
          <div className="receipt-card mt-8 flex items-center justify-between p-5">
            <p className="text-sm text-ink">
              Ada <span className="font-semibold">{summary?.pendingWithdrawals}</span> permintaan
              penarikan yang menunggu diproses.
            </p>
            <a href="/admin/withdrawals" className="btn-primary !px-4 !py-2 text-sm">
              Proses sekarang
            </a>
          </div>
        )}
      </div>
    </main>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="receipt-card p-5">
      <p className="text-xs uppercase tracking-wide text-ink-soft">{label}</p>
      <p className={`mt-2 font-mono text-xl font-semibold ${accent ? "text-stamp" : "text-ink"}`}>{value}</p>
    </div>
  );
}
