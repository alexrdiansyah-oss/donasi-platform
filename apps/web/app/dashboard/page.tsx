"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, formatRupiah } from "@/lib/api";

type Summary = { balance: number; totalCollected: number; donationCount: number };
type Donation = { id: string; donorName: string | null; isAnonymous: boolean; message: string | null; amount: number; paidAt: string };

export default function DashboardPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [username, setUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.push("/login");
      return;
    }
    Promise.all([api.me(), api.dashboardSummary(), api.dashboardDonations()])
      .then(([me, sum, dons]) => {
        setUsername(me.username);
        setSummary(sum);
        setDonations(dons.data);
      })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  function handleLogout() {
    localStorage.removeItem("token");
    router.push("/");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="font-mono text-sm text-ink-soft">Memuat dashboard...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-4xl px-5 py-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-display text-lg font-bold text-ink">
            Kirimi<span className="text-stamp">.</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            {username && (
              <Link href={`/${username}`} target="_blank" className="text-ink-soft hover:text-ink">
                Lihat halamanku ↗
              </Link>
            )}
            <button onClick={handleLogout} className="text-ink-soft hover:text-ink">
              Keluar
            </button>
          </div>
        </div>

        <h1 className="mt-8 font-display text-2xl font-bold text-ink">Dashboard</h1>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Saldo tersedia" value={formatRupiah(summary?.balance ?? 0)} accent />
          <StatCard label="Total terkumpul" value={formatRupiah(summary?.totalCollected ?? 0)} />
          <StatCard label="Jumlah dukungan" value={String(summary?.donationCount ?? 0)} />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/dashboard/withdrawals" className="btn-primary">
            Tarik saldo
          </Link>
          <Link href="/dashboard/overlay-settings" className="btn-secondary">
            Alert & Media Share
          </Link>
          <Link href="/dashboard/milestones" className="btn-secondary">
            Milestone
          </Link>
        </div>

        <h2 className="mt-10 font-display text-sm font-semibold uppercase tracking-wide text-ink-soft">
          Riwayat dukungan
        </h2>
        <div className="mt-3 space-y-3">
          {donations.length === 0 && (
            <div className="receipt-card p-6 text-center text-sm text-ink-soft">
              Belum ada dukungan masuk. Bagikan link halamanmu untuk mulai menerima donasi.
            </div>
          )}
          {donations.map((d) => (
            <div key={d.id} className="receipt-card flex items-center justify-between p-4">
              <div>
                <p className="font-display text-sm font-semibold text-ink">
                  {d.isAnonymous ? "Hamba Allah" : d.donorName || "Donatur"}
                </p>
                {d.message && <p className="mt-0.5 text-sm text-ink-soft">"{d.message}"</p>}
                <p className="mt-1 font-mono text-xs text-ink-soft">
                  {new Date(d.paidAt).toLocaleString("id-ID")}
                </p>
              </div>
              <span className="font-mono text-sm font-semibold text-cash">{formatRupiah(d.amount)}</span>
            </div>
          ))}
        </div>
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
