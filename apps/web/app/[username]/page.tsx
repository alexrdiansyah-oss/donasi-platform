"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api, formatRupiah } from "@/lib/api";

const QUICK_AMOUNTS = [5000, 10000, 25000, 50000, 100000];

type Milestone = { id: string; title: string; targetAmount: number };

type PageData = {
  pageTitle: string;
  description: string | null;
  targetAmount: number | null;
  currentAmount: number;
  user: { username: string; displayName: string; avatarUrl: string | null; bio: string | null };
  donations: { donorName: string | null; isAnonymous: boolean; message: string | null; amount: number; paidAt: string }[];
  milestones: Milestone[];
};

export default function CreatorPage() {
  const { username } = useParams<{ username: string }>();
  const [page, setPage] = useState<PageData | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [amount, setAmount] = useState<number>(10000);
  const [customAmount, setCustomAmount] = useState("");
  const [donorName, setDonorName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [message, setMessage] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Perekaman voice note
  const [isRecording, setIsRecording] = useState(false);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    api
      .getPage(username)
      .then(setPage)
      .catch(() => setNotFound(true));
  }, [username]);

  const finalAmount = customAmount ? Number(customAmount) : amount;
  const progress = page?.targetAmount ? Math.min(100, (page.currentAmount / page.targetAmount) * 100) : null;

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setVoiceBlob(blob);
        setVoicePreviewUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      setError("Tidak bisa akses mikrofon. Pastikan izin browser sudah diberikan.");
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  }

  function removeVoiceNote() {
    setVoiceBlob(null);
    setVoicePreviewUrl(null);
  }

  async function handleDonate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!finalAmount || finalAmount < 5000) {
      setError("Minimal donasi Rp5.000");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createDonation({
        username,
        donorName: donorName || undefined,
        isAnonymous,
        message: message || undefined,
        amount: finalAmount,
        mediaUrl: mediaUrl || undefined,
      });

      if (voiceBlob) {
        await api.uploadVoiceNote(res.donationId, voiceBlob);
      }

      window.location.href = res.paymentUrl;
    } catch (err: any) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  if (notFound) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 text-center">
        <div>
          <p className="font-display text-2xl font-bold text-ink">Halaman tidak ditemukan</p>
          <p className="mt-2 text-ink-soft">Cek lagi username-nya, atau mungkin halaman ini belum aktif.</p>
          <Link href="/" className="btn-secondary mt-6 inline-flex">
            Kembali ke beranda
          </Link>
        </div>
      </main>
    );
  }

  if (!page) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="font-mono text-sm text-ink-soft">Memuat halaman...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-5xl px-5 py-10">
        <Link href="/" className="font-display text-lg font-bold text-ink">
          Kirimi<span className="text-stamp">.</span>
        </Link>

        <div className="mt-8 grid gap-8 lg:grid-cols-5">
          {/* Kolom kiri: profil kreator + milestone + riwayat donasi */}
          <div className="lg:col-span-2">
            <div className="h-20 w-20 rounded-full bg-cash-light font-display text-2xl font-bold text-cash flex items-center justify-center">
              {page.user.displayName.charAt(0).toUpperCase()}
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold text-ink">{page.user.displayName}</h1>
            <p className="text-sm text-ink-soft">@{page.user.username}</p>
            {page.description && <p className="mt-3 text-sm text-ink-soft">{page.description}</p>}

            {page.targetAmount && progress !== null && (
              <div className="mt-6">
                <div className="mb-2 flex items-baseline justify-between font-mono text-sm">
                  <span className="font-semibold text-ink">{formatRupiah(page.currentAmount)}</span>
                  <span className="text-ink-soft">dari {formatRupiah(page.targetAmount)}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-paper-dim">
                  <div className="h-full bg-cash transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {page.milestones.length > 0 && (
              <>
                <h2 className="mt-10 font-display text-sm font-semibold uppercase tracking-wide text-ink-soft">
                  Milestone
                </h2>
                <div className="mt-3 space-y-2">
                  {page.milestones.map((m) => {
                    const unlocked = page.currentAmount >= m.targetAmount;
                    return (
                      <div
                        key={m.id}
                        className={`flex items-center justify-between rounded-sm border px-3 py-2 text-sm ${
                          unlocked ? "border-cash bg-cash-light" : "border-line/60 bg-paper-dim/40"
                        }`}
                      >
                        <span className={unlocked ? "font-medium text-cash" : "text-ink-soft"}>
                          {unlocked ? "✓ " : ""}
                          {m.title}
                        </span>
                        <span className="font-mono text-xs text-ink-soft">{formatRupiah(m.targetAmount)}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <h2 className="mt-10 font-display text-sm font-semibold uppercase tracking-wide text-ink-soft">
              Dukungan terbaru
            </h2>
            <div className="mt-3 space-y-3">
              {page.donations.length === 0 && (
                <p className="text-sm text-ink-soft">Belum ada dukungan. Jadilah yang pertama!</p>
              )}
              {page.donations.map((d, i) => (
                <div key={i} className="receipt-card p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-semibold text-ink">
                      {d.isAnonymous ? "Hamba Allah" : d.donorName || "Donatur"}
                    </span>
                    <span className="font-mono text-sm font-semibold text-cash">{formatRupiah(d.amount)}</span>
                  </div>
                  {d.message && <p className="mt-1 text-sm text-ink-soft">"{d.message}"</p>}
                </div>
              ))}
            </div>
          </div>

          {/* Kolom kanan: form donasi */}
          <div className="lg:col-span-3">
            <form onSubmit={handleDonate} className="receipt-card p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-ink">Traktir {page.user.displayName}</h2>

              <fieldset className="mt-6">
                <legend className="mb-2 text-sm font-medium text-ink">Pilih nominal</legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {QUICK_AMOUNTS.map((amt) => (
                    <button
                      type="button"
                      key={amt}
                      onClick={() => {
                        setAmount(amt);
                        setCustomAmount("");
                      }}
                      className={`rounded-sm border px-2 py-2 font-mono text-sm transition-colors ${
                        !customAmount && amount === amt
                          ? "border-stamp bg-stamp text-paper"
                          : "border-line text-ink hover:border-ink"
                      }`}
                    >
                      {amt >= 1000 ? `${amt / 1000}rb` : amt}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={5000}
                  step={1000}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Atau masukkan nominal lain"
                  className="input-field mt-3 font-mono"
                />
              </fieldset>

              <div className="mt-5">
                <label htmlFor="donorName" className="mb-1 block text-sm font-medium text-ink">
                  Nama kamu
                </label>
                <input
                  id="donorName"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  disabled={isAnonymous}
                  className="input-field disabled:opacity-50"
                  placeholder="Fan Setia"
                />
                <label className="mt-2 flex items-center gap-2 text-sm text-ink-soft">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="h-4 w-4 rounded-sm border-line accent-stamp"
                  />
                  Kirim sebagai anonim
                </label>
              </div>

              <div className="mt-5">
                <label htmlFor="message" className="mb-1 block text-sm font-medium text-ink">
                  Pesan (opsional)
                </label>
                <textarea
                  id="message"
                  rows={3}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="input-field resize-none"
                  placeholder="Semangat terus kontennya!"
                />
              </div>

              <div className="mt-5">
                <label htmlFor="mediaUrl" className="mb-1 block text-sm font-medium text-ink">
                  Link YouTube (opsional, akan diputar di stream)
                </label>
                <input
                  id="mediaUrl"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  className="input-field"
                  placeholder="https://youtube.com/watch?v=..."
                />
              </div>

              <div className="mt-5">
                <p className="mb-1 text-sm font-medium text-ink">Voice note (opsional)</p>
                {!voicePreviewUrl && (
                  <button
                    type="button"
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                      isRecording
                        ? "border-stamp bg-stamp text-paper"
                        : "border-line text-ink hover:border-ink"
                    }`}
                  >
                    {isRecording ? "● Berhenti merekam" : "🎙 Rekam pesan suara"}
                  </button>
                )}
                {voicePreviewUrl && (
                  <div className="flex items-center gap-3">
                    <audio controls src={voicePreviewUrl} className="h-10 flex-1" />
                    <button
                      type="button"
                      onClick={removeVoiceNote}
                      className="text-xs font-medium text-stamp hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>

              {error && (
                <p role="alert" className="mt-4 rounded-sm bg-stamp/10 px-3 py-2 text-sm text-stamp-dark">
                  {error}
                </p>
              )}

              <div className="dotted-divider my-6" />

              <div className="flex items-center justify-between">
                <span className="text-sm text-ink-soft">Total</span>
                <span className="font-mono text-2xl font-semibold text-ink">
                  {formatRupiah(finalAmount || 0)}
                </span>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full">
                {submitting ? "Menyiapkan pembayaran..." : "Kirim dukungan"}
              </button>
              <p className="mt-3 text-center text-xs text-ink-soft">
                Dibayar lewat QRIS, e-wallet, atau transfer bank via Midtrans.
              </p>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
