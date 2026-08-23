"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { io } from "socket.io-client";
import { api, formatRupiah, API_URL } from "@/lib/api";

type Alert = {
  donorName: string;
  amount: number;
  message: string | null;
  mediaUrl: string | null;
  voiceNoteUrl: string | null;
};

function extractYoutubeId(url: string) {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([\w-]+)/);
  return match ? match[1] : null;
}

export default function OverlayPage() {
  const { token } = useParams<{ token: string }>();
  const [current, setCurrent] = useState<Alert | null>(null);
  const [visible, setVisible] = useState(false);
  const [duration, setDuration] = useState(8);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    api
      .overlayInfo(token)
      .then((info) => setDuration(info.alertDuration))
      .catch(() => setInvalid(true));

    const socket = io(API_URL);
    socket.emit("join_overlay", token);

    socket.on("new_donation", (alert: Alert) => {
      setCurrent(alert);
      setVisible(true);
      setTimeout(() => setVisible(false), (alert.voiceNoteUrl ? 12 : duration) * 1000);
    });

    return () => {
      socket.disconnect();
    };
  }, [token, duration]);

  useEffect(() => {
    if (visible && current?.voiceNoteUrl) {
      const audio = new Audio(`${API_URL}${current.voiceNoteUrl}`);
      audio.play().catch(() => {});
    }
  }, [visible, current]);

  if (invalid) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="font-mono text-xs text-stamp">Link overlay tidak valid.</p>
      </main>
    );
  }

  const youtubeId = current?.mediaUrl ? extractYoutubeId(current.mediaUrl) : null;

  // Background harus transparan supaya OBS Browser Source hanya menampilkan alert-nya
  return (
    <main style={{ background: "transparent" }} className="flex min-h-screen items-center justify-center p-8">
      {current && (
        <div
          className={`w-full max-w-md transition-all duration-500 ${
            visible ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0"
          }`}
        >
          <div className="receipt-card p-6">
            <p className="font-mono text-xs uppercase tracking-widest text-stamp">Dukungan baru</p>
            <p className="mt-2 font-display text-xl font-bold text-ink">{current.donorName}</p>
            <p className="mt-1 font-mono text-3xl font-semibold text-cash">{formatRupiah(current.amount)}</p>
            {current.message && <p className="mt-2 text-sm text-ink-soft">"{current.message}"</p>}
          </div>

          {youtubeId && (
            <div className="receipt-card mt-3 overflow-hidden p-0">
              <iframe
                width="100%"
                height="220"
                src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1`}
                title="Video request"
                allow="autoplay; encrypted-media"
                style={{ border: 0, display: "block" }}
              />
            </div>
          )}
        </div>
      )}
    </main>
  );
}
