"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/users", label: "Kreator" },
  { href: "/admin/withdrawals", label: "Penarikan" },
];

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  function handleLogout() {
    localStorage.removeItem("token");
    router.push("/login");
  }

  return (
    <header className="border-b border-line/40">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <div className="flex items-center gap-8">
          <Link href="/admin" className="font-display text-lg font-bold text-ink">
            Kirimi<span className="text-stamp">.</span>{" "}
            <span className="font-mono text-xs font-normal uppercase tracking-widest text-ink-soft">
              Admin
            </span>
          </Link>
          <nav className="flex gap-1 text-sm">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-sm px-3 py-2 font-medium transition-colors ${
                  pathname === item.href ? "bg-ink text-paper" : "text-ink-soft hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <button onClick={handleLogout} className="text-sm text-ink-soft hover:text-ink">
          Keluar
        </button>
      </div>
    </header>
  );
}
