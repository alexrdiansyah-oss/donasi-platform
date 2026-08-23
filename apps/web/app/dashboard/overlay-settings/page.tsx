"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, API_URL } from "@/lib/api";

export default function OverlaySettingsPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [alertDuration, setAlertDuration] = useState(8);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.push("/login");
      return;
    }
    api.overlaySettings().then((s) => {
      setToken(s.overlayToken);
      setAlertDuration(s.alertDuration);
    });
  }, [router]);

  const overlayUrl =
    typeof window !== "undefined" ? `${window.location.origin}/overlay/${token}` : "";

  function copyLink() {
    navigator.clipboard.writeText(overlayUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function saveDuration() {
    setSaving(true);
    setMessage(null);
    try {
      await api.updateOverlaySettings(alertDuration);
      setMessage("Pengaturan disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function regenerate() {
    if (!confirm("Link overlay lama akan berhenti berfungsi. Kamu perlu update ulang di OBS. Lanjutkan?")) {
      return;
    }
    setRegenerating(true);
    try {
      const res = await api.regenerateOverlayToken();
      setToken(res.overlayToken);
      setMessage("Link overlay baru berhasil dibuat. Update URL ini di OBS Browser Source kamu.");
    } finally {
      setRegenerating(false);
    }
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-2xl px-5 py-8">
        <Link href="/dashboard" className="text-sm text-ink-soft hover:text-ink">
          ← Kembali ke dashboard
        </Link>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink">OBS & Alert</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Pasang link ini di OBS sebagai Browser Source supaya alert donasi muncul otomatis saat live.
        </p>

        <div className="receipt-card mt-6 p-6">
          <p className="text-sm font-medium text-ink">Link overlay kamu</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              readOnly
              value={overlayUrl}
              className="input-field flex-1 font-mono text-xs"
              onFocus={(e) => e.target.select()}
            />
            <button onClick={copyLink} className="btn-secondary whitespace-nowrap !px-4 !py-2 text-sm">
              {copied ? "Tersalin!" : "Salin link"}
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-soft">
            Di OBS: Sources → Add → Browser Source → tempel link ini. Background otomatis transparan.
          </p>

          <button
            onClick={regenerate}
            disabled={regenerating}
            className="mt-4 text-xs font-medium text-stamp hover:underline disabled:opacity-50"
          >
            {regenerating ? "Membuat link baru..." : "Buat ulang link (kalau bocor ke orang lain)"}
          </button>
        </div>

        <div className="receipt-card mt-6 p-6">
          <label htmlFor="duration" className="block text-sm font-medium text-ink">
            Durasi alert muncul di layar
          </label>
          <div className="mt-3 flex items-center gap-3">
            <input
              id="duration"
              type="range"
              min={3}
              max={60}
              value={alertDuration}
              onChange={(e) => setAlertDuration(Number(e.target.value))}
              className="flex-1 accent-stamp"
            />
            <span className="w-16 font-mono text-sm font-semibold text-ink">{alertDuration} detik</span>
          </div>
          {message && (
            <p role="status" className="mt-3 rounded-sm bg-cash-light px-3 py-2 text-sm text-cash">
              {message}
            </p>
          )}
          <button onClick={saveDuration} disabled={saving} className="btn-primary mt-4">
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </div>
    </main>
  );
}
