"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", email: "", password: "", displayName: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await api.register(form);
      localStorage.setItem("token", data.token);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="receipt-card w-full max-w-sm p-8">
        <Link href="/" className="font-display text-lg font-bold text-ink">
          Kirimi<span className="text-stamp">.</span>
        </Link>
        <h1 className="mt-6 font-display text-2xl font-bold text-ink">Buat halaman donasi</h1>
        <p className="mt-1 text-sm text-ink-soft">Gratis, siap pakai dalam 2 menit.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="displayName" className="mb-1 block text-sm font-medium text-ink">
              Nama tampilan
            </label>
            <input
              id="displayName"
              required
              value={form.displayName}
              onChange={(e) => update("displayName", e.target.value)}
              className="input-field"
              placeholder="Budi Streamer"
            />
          </div>
          <div>
            <label htmlFor="username" className="mb-1 block text-sm font-medium text-ink">
              Username halaman
            </label>
            <div className="flex items-center overflow-hidden rounded-sm border border-line bg-paper focus-within:border-stamp">
              <span className="px-3 text-sm text-ink-soft">kirimi.id/</span>
              <input
                id="username"
                required
                pattern="[a-zA-Z0-9_]+"
                value={form.username}
                onChange={(e) => update("username", e.target.value.toLowerCase())}
                className="w-full bg-transparent py-3 pr-4 text-ink outline-none"
                placeholder="budi"
              />
            </div>
          </div>
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-ink">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              className="input-field"
              placeholder="kamu@email.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-ink">
              Kata sandi
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              className="input-field"
              placeholder="Minimal 8 karakter"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-sm bg-stamp/10 px-3 py-2 text-sm text-stamp-dark">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Membuat akun..." : "Buat akun"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-soft">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-medium text-stamp hover:underline">
            Masuk
          </Link>
        </p>
      </div>
    </main>
  );
}
