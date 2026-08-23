import Link from "next/link";

export function Navbar() {
  return (
    <header className="border-b border-line/40">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <Link href="/" className="font-display text-xl font-bold tracking-tight text-ink">
          Kirimi<span className="text-stamp">.</span>
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/login" className="px-3 py-2 font-medium text-ink-soft hover:text-ink">
            Masuk
          </Link>
          <Link href="/register" className="btn-primary !px-4 !py-2 text-sm">
            Buat halaman
          </Link>
        </nav>
      </div>
    </header>
  );
}
