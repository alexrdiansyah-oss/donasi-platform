"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, formatRupiah } from "@/lib/api";

const MIN_WITHDRAWAL = 50000;

type Withdrawal = { id: string; amount: number; status: string; createdAt: string };

const STATUS_LABEL: Record<string, string> = {
  REQUESTED: "Menunggu diproses",
  PROCESSING: "Sedang diproses",
  COMPLETED: "Selesai",
  REJECTED: "Ditolak",
};

export default function WithdrawalsPage() {
  const router = useRouter();
  const [balance, setBalance] = useState(0);
  const [amount, setAmount] = useState("");
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.push("/login");
      return;
    }
    Promise.all([api.wallet(), api.withdrawals()]).then(([w, list]) => {
      setBalance(w.balance);
      setWithdrawals(list);
    });
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const value = Number(amount);
    if (value < MIN_WITHDRAWAL) {
      setError(`Minimal penarikan ${formatRupiah(MIN_WITHDRAWAL)}`);
      return;
    }
    if (value > balance) {
      setError("Saldo tidak mencukupi");
      return;
    }

    setSubmitting(true);
    try {
      await api.requestWithdrawal(value);
      setSuccess("Permintaan penarikan berhasil dikirim.");
      setAmount("");
      const [w, list] = await Promise.all([api.wallet(), api.withdrawals()]);
      setBalance(w.balance);
      setWithdrawals(list);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-2xl px-5 py-8">
        <Link href="/dashboard" className="text-sm text-ink-soft hover:text-ink">
          ← Kembali ke dashboard
        </Link>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink">Tarik saldo</h1>

        <div className="receipt-card mt-6 p-6">
          <p className="text-xs uppercase tracking-wide text-ink-soft">Saldo tersedia</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-stamp">{formatRupiah(balance)}</p>

          <form onSubmit={handleSubmit} className="mt-6">
            <label htmlFor="amount" className="mb-1 block text-sm font-medium text-ink">
              Nominal penarikan
            </label>
            <input
              id="amount"
              type="number"
              min={MIN_WITHDRAWAL}
              step={1000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input-field font-mono"
              placeholder={`Minimal ${formatRupiah(MIN_WITHDRAWAL)}`}
              required
            />
            {error && (
              <p role="alert" className="mt-3 rounded-sm bg-stamp/10 px-3 py-2 text-sm text-stamp-dark">
                {error}
              </p>
            )}
            {success && (
              <p role="status" className="mt-3 rounded-sm bg-cash-light px-3 py-2 text-sm text-cash">
                {success}
              </p>
            )}
            <button type="submit" disabled={submitting} className="btn-primary mt-4 w-full">
              {submitting ? "Mengirim permintaan..." : "Ajukan penarikan"}
            </button>
          </form>
        </div>

        <h2 className="mt-10 font-display text-sm font-semibold uppercase tracking-wide text-ink-soft">
          Riwayat penarikan
        </h2>
        <div className="mt-3 space-y-3">
          {withdrawals.length === 0 && (
            <p className="text-sm text-ink-soft">Belum ada riwayat penarikan.</p>
          )}
          {withdrawals.map((w) => (
            <div key={w.id} className="receipt-card flex items-center justify-between p-4">
              <div>
                <p className="font-mono text-sm font-semibold text-ink">{formatRupiah(w.amount)}</p>
                <p className="text-xs text-ink-soft">{new Date(w.createdAt).toLocaleString("id-ID")}</p>
              </div>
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
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
