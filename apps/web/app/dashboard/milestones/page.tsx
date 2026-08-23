"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, formatRupiah } from "@/lib/api";

type Milestone = { id: string; title: string; targetAmount: number };

export default function MilestonesPage() {
  const router = useRouter();
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.push("/login");
      return;
    }
    load();
  }, [router]);

  function load() {
    api
      .myMilestones()
      .then(setMilestones)
      .finally(() => setLoading(false));
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !targetAmount || Number(targetAmount) < 1000) {
      setError("Isi judul dan target minimal Rp1.000");
      return;
    }

    setSubmitting(true);
    try {
      await api.createMilestone({ title: title.trim(), targetAmount: Number(targetAmount) });
      setTitle("");
      setTargetAmount("");
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
    await api.deleteMilestone(id);
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-2xl px-5 py-8">
        <Link href="/dashboard" className="text-sm text-ink-soft hover:text-ink">
          ← Kembali ke dashboard
        </Link>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink">Milestone</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Buat target bertingkat, mis. "Rp500rb: main horror game" — tampil otomatis di halaman
          donasimu dan terbuka saat total terkumpul mencapainya.
        </p>

        <form onSubmit={handleAdd} className="receipt-card mt-6 p-6">
          <p className="text-sm font-medium text-ink">Tambah milestone baru</p>
          <div className="mt-3 space-y-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul, mis. Main horror game"
              className="input-field"
            />
            <input
              type="number"
              min={1000}
              step={1000}
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="Target nominal, mis. 500000"
              className="input-field font-mono"
            />
          </div>
          {error && (
            <p role="alert" className="mt-3 rounded-sm bg-stamp/10 px-3 py-2 text-sm text-stamp-dark">
              {error}
            </p>
          )}
          <button type="submit" disabled={submitting} className="btn-primary mt-4">
            {submitting ? "Menambahkan..." : "Tambah milestone"}
          </button>
        </form>

        <div className="mt-6 space-y-3">
          {loading && <p className="font-mono text-sm text-ink-soft">Memuat...</p>}
          {!loading && milestones.length === 0 && (
            <p className="text-sm text-ink-soft">Belum ada milestone. Tambahkan yang pertama di atas.</p>
          )}
          {milestones
            .slice()
            .sort((a, b) => a.targetAmount - b.targetAmount)
            .map((m) => (
              <div key={m.id} className="receipt-card flex items-center justify-between p-4">
                <div>
                  <p className="font-display text-sm font-semibold text-ink">{m.title}</p>
                  <p className="font-mono text-xs text-ink-soft">{formatRupiah(m.targetAmount)}</p>
                </div>
                <button
                  onClick={() => handleDelete(m.id)}
                  className="text-xs font-medium text-stamp hover:underline"
                >
                  Hapus
                </button>
              </div>
            ))}
        </div>
      </div>
    </main>
  );
}
