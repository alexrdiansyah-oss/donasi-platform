import Link from "next/link";
import { Navbar } from "@/components/Navbar";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <Navbar />

      <section className="mx-auto grid max-w-5xl gap-10 px-5 py-16 md:grid-cols-2 md:items-center md:py-24">
        <div>
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-stamp">
            Platform dukungan kreator
          </p>
          <h1 className="font-display text-4xl font-bold leading-[1.1] text-ink sm:text-5xl">
            Kirim dukungan, secepat kirim struk.
          </h1>
          <p className="mt-5 max-w-md font-body text-lg text-ink-soft">
            Bikin halaman donasi dalam 2 menit. Fan cukup scan QRIS, kamu langsung dapat notifikasi
            —lengkap dengan alert di layar stream.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="btn-primary">
              Mulai gratis
            </Link>
            <Link href="/budi" className="btn-secondary">
              Lihat contoh halaman
            </Link>
          </div>
          <div className="mt-10 flex gap-8 font-mono text-sm text-ink-soft">
            <div>
              <div className="text-2xl font-semibold text-ink">5%</div>
              <div>biaya platform</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-ink">QRIS</div>
              <div>+ VA & e-wallet</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-ink">Realtime</div>
              <div>alert ke overlay</div>
            </div>
          </div>
        </div>

        {/* Mockup kartu struk donasi sebagai elemen hero */}
        <div className="receipt-card mx-auto w-full max-w-sm rotate-1 p-6">
          <div className="mb-4 flex items-center justify-between font-mono text-xs text-ink-soft">
            <span>NO. 0248</span>
            <span>21:04 WIB</span>
          </div>
          <div className="mb-1 font-display text-sm font-semibold text-ink">Dari: Fan Setia</div>
          <p className="mb-4 font-body text-sm text-ink-soft">
            "Semangat live-nya kak, ditunggu part 2!"
          </p>
          <div className="dotted-divider mb-4" />
          <div className="mb-4 flex items-baseline justify-between">
            <span className="font-body text-sm text-ink-soft">Nominal</span>
            <span className="font-mono text-2xl font-semibold text-ink">Rp50.000</span>
          </div>
          <div className="flex justify-end">
            <span className="paid-stamp text-sm">LUNAS</span>
          </div>
        </div>
      </section>

      <section className="border-t border-line/40 bg-paper-dim/60">
        <div className="mx-auto max-w-5xl px-5 py-16">
          <h2 className="font-display text-2xl font-bold text-ink">Kenapa Kirimi</h2>
          <div className="mt-8 grid gap-8 sm:grid-cols-3">
            <Feature
              title="Cair cepat"
              body="Saldo masuk otomatis begitu pembayaran dikonfirmasi. Tarik kapan saja ke rekeningmu."
            />
            <Feature
              title="Alert langsung"
              body="Tambahkan overlay ke OBS, alert donasi muncul real-time saat kamu live."
            />
            <Feature
              title="Transparan"
              body="Semua riwayat donasi dan biaya tercatat rapi di dashboard, tidak ada biaya tersembunyi."
            />
          </div>
        </div>
      </section>
    </main>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-2 font-body text-sm text-ink-soft">{body}</p>
    </div>
  );
}
