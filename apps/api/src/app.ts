import express from "express";
import cors from "cors";
import path from "path";

import authRoutes from "./routes/auth.routes";
import pagesRoutes from "./routes/pages.routes";
import donationsRoutes from "./routes/donations.routes";
import webhooksRoutes from "./routes/webhooks.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import withdrawalsRoutes from "./routes/withdrawals.routes";
import adminRoutes from "./routes/admin.routes";
import overlayRoutes from "./routes/overlay.routes";

export const app = express();

app.use(cors());
app.use(express.json());

// Voice note yang diupload disajikan sebagai file statis, mis: /uploads/voice-notes/abc.webm
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/pages", pagesRoutes);
app.use("/api/donations", donationsRoutes);
app.use("/api/webhooks", webhooksRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/withdrawals", withdrawalsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/overlay", overlayRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Endpoint tidak ditemukan" });
});
