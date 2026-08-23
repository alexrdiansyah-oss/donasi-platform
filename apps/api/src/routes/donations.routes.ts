import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import midtransClient from "midtrans-client";
import { prisma } from "../utils/prisma";
import { calculateFee } from "../utils/fee";
import { getIO } from "../realtime";

const router = Router();

const YOUTUBE_REGEX = /^https?:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/;

const snap = new midtransClient.Snap({
  isProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
  serverKey: process.env.MIDTRANS_SERVER_KEY as string,
  clientKey: process.env.MIDTRANS_CLIENT_KEY as string,
});

const createDonationSchema = z.object({
  username: z.string(),
  donorName: z.string().optional(),
  isAnonymous: z.boolean().default(false),
  message: z.string().max(500).optional(),
  amount: z.number().int().min(5000, "Minimal donasi Rp5.000"),
  mediaUrl: z
    .string()
    .optional()
    .refine((v) => !v || YOUTUBE_REGEX.test(v), { message: "Link harus berupa URL YouTube yang valid" }),
});

// Buat donasi baru: simpan record PENDING lalu generate link pembayaran Midtrans
router.post("/", async (req, res) => {
  const parsed = createDonationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { username, donorName, isAnonymous, message, amount, mediaUrl } = parsed.data;

  const page = await prisma.donationPage.findFirst({
    where: { user: { username }, isActive: true },
  });
  if (!page) return res.status(404).json({ error: "Halaman kreator tidak ditemukan" });

  const { platformFee, netAmount } = calculateFee(amount);

  const donation = await prisma.donation.create({
    data: {
      donationPageId: page.id,
      donorName: isAnonymous ? null : donorName,
      isAnonymous,
      message,
      amount,
      platformFee,
      netAmount,
      status: "PENDING",
      mediaUrl,
    },
  });

  // Buat transaksi di Midtrans Snap
  const transaction = await snap.createTransaction({
    transaction_details: {
      order_id: donation.id,
      gross_amount: amount,
    },
    customer_details: {
      first_name: isAnonymous ? "Hamba Allah" : donorName || "Donatur",
    },
  });

  await prisma.donation.update({
    where: { id: donation.id },
    data: { gatewayTransactionId: donation.id },
  });

  res.status(201).json({
    donationId: donation.id,
    paymentUrl: transaction.redirect_url,
    token: transaction.token,
  });
});

// Polling status dari frontend (opsional, selain realtime websocket)
router.get("/:id/status", async (req, res) => {
  const donation = await prisma.donation.findUnique({ where: { id: req.params.id } });
  if (!donation) return res.status(404).json({ error: "Donasi tidak ditemukan" });
  res.json({ status: donation.status });
});

// --- Upload voice note ---

const VOICE_NOTE_DIR = path.join(process.cwd(), "uploads", "voice-notes");
fs.mkdirSync(VOICE_NOTE_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, VOICE_NOTE_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || ".webm";
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 3 * 1024 * 1024 }, // maks 3MB, cukup untuk voice note singkat
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("audio/")) {
      return cb(new Error("File harus berupa audio"));
    }
    cb(null, true);
  },
});

router.post("/:id/voice-note", upload.single("audio"), async (req, res) => {
  const donation = await prisma.donation.findUnique({ where: { id: req.params.id } });
  if (!donation) return res.status(404).json({ error: "Donasi tidak ditemukan" });
  if (!req.file) return res.status(400).json({ error: "File audio tidak ditemukan" });

  const relativePath = `/uploads/voice-notes/${req.file.filename}`;

  await prisma.donation.update({
    where: { id: donation.id },
    data: { voiceNoteUrl: relativePath },
  });

  res.status(201).json({ voiceNoteUrl: relativePath });
});

export default router;
