export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

async function request(path: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error?.formErrors?.[0] || data.error || "Terjadi kesalahan");
  }
  return data;
}

export const api = {
  register: (body: { username: string; email: string; password: string; displayName: string }) =>
    request("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    request("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),

  me: () => request("/api/auth/me"),

  getPage: (username: string) => request(`/api/pages/${username}`),

  createDonation: (body: {
    username: string;
    donorName?: string;
    isAnonymous: boolean;
    message?: string;
    amount: number;
    mediaUrl?: string;
  }) => request("/api/donations", { method: "POST", body: JSON.stringify(body) }),

  donationStatus: (id: string) => request(`/api/donations/${id}/status`),

  uploadVoiceNote: async (donationId: string, blob: Blob) => {
    const form = new FormData();
    form.append("audio", blob, "voice-note.webm");
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const res = await fetch(`${API_URL}/api/donations/${donationId}/voice-note`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Gagal upload voice note");
    return data;
  },

  // Overlay OBS
  overlaySettings: () => request("/api/pages/me/overlay-settings"),
  updateOverlaySettings: (alertDuration: number) =>
    request("/api/pages/me/overlay-settings", { method: "PUT", body: JSON.stringify({ alertDuration }) }),
  regenerateOverlayToken: () => request("/api/pages/me/overlay-token/regenerate", { method: "POST" }),
  overlayInfo: (token: string) => request(`/api/overlay/${token}`),

  // Milestone
  myMilestones: () => request("/api/pages/me/milestones"),
  createMilestone: (body: { title: string; targetAmount: number }) =>
    request("/api/pages/me/milestones", { method: "POST", body: JSON.stringify(body) }),
  deleteMilestone: (id: string) => request(`/api/pages/me/milestones/${id}`, { method: "DELETE" }),

  dashboardSummary: () => request("/api/dashboard/summary"),
  dashboardDonations: () => request("/api/dashboard/donations"),
  wallet: () => request("/api/dashboard/wallet"),
  requestWithdrawal: (amount: number) =>
    request("/api/withdrawals", { method: "POST", body: JSON.stringify({ amount }) }),
  withdrawals: () => request("/api/withdrawals"),

  // Admin
  adminSummary: () => request("/api/admin/summary"),
  adminUsers: (q?: string) => request(`/api/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  adminSuspendUser: (id: string, suspend: boolean) =>
    request(`/api/admin/users/${id}/suspend`, { method: "PATCH", body: JSON.stringify({ suspend }) }),
  adminWithdrawals: (status?: string) =>
    request(`/api/admin/withdrawals${status ? `?status=${status}` : ""}`),
  adminApproveWithdrawal: (id: string) =>
    request(`/api/admin/withdrawals/${id}/approve`, { method: "PATCH" }),
  adminRejectWithdrawal: (id: string) =>
    request(`/api/admin/withdrawals/${id}/reject`, { method: "PATCH" }),
};

export function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
    amount
  );
}
