import { Router } from "express";
import { prisma } from "../utils/prisma";
import { generateOverlayToken } from "../utils/token";
import { requireAuth, AuthedRequest } from "../middlewares/auth.middleware";

const router = Router();

// Data publik halaman donasi kreator, dipakai untuk render halaman /:username
router.get("/:username", async (req, res) => {
  const page = await prisma.donationPage.findFirst({
    where: { user: { username: req.params.username, isSuspended: false }, isActive: true },
    include: {
      user: { select: { username: true, displayName: true, avatarUrl: true, bio: true } },
      donations: {
        where: { status: "PAID" },
        orderBy: { paidAt: "desc" },
        take: 10,
        select: { donorName: true, isAnonymous: true, message: true, amount: true, paidAt: true },
      },
      milestones: { orderBy: { targetAmount: "asc" } },
    },
  });

  if (!page) return res.status(404).json({ error: "Halaman tidak ditemukan" });
  res.json(page);
});

router.put("/me", requireAuth, async (req: AuthedRequest, res) => {
  const { pageTitle, description, targetAmount } = req.body;

  const page = await prisma.donationPage.updateMany({
    where: { userId: req.userId },
    data: { pageTitle, description, targetAmount },
  });

  res.json({ updated: page.count });
});

// --- Pengaturan overlay OBS ---

router.get("/me/overlay-settings", requireAuth, async (req: AuthedRequest, res) => {
  const page = await prisma.donationPage.findFirst({ where: { userId: req.userId } });
  if (!page) return res.status(404).json({ error: "Halaman tidak ditemukan" });
  res.json({ overlayToken: page.overlayToken, alertDuration: page.alertDuration });
});

router.put("/me/overlay-settings", requireAuth, async (req: AuthedRequest, res) => {
  const alertDuration = Number(req.body.alertDuration);
  if (!alertDuration || alertDuration < 3 || alertDuration > 30) {
    return res.status(400).json({ error: "Durasi alert harus antara 3-30 detik" });
  }

  await prisma.donationPage.updateMany({
    where: { userId: req.userId },
    data: { alertDuration },
  });

  res.json({ alertDuration });
});

// Regenerate token: dipakai kalau link overlay lama bocor/ke-share ke orang lain
router.post("/me/overlay-token/regenerate", requireAuth, async (req: AuthedRequest, res) => {
  const newToken = generateOverlayToken();

  await prisma.donationPage.updateMany({
    where: { userId: req.userId },
    data: { overlayToken: newToken },
  });

  res.json({ overlayToken: newToken });
});

// --- Milestone / target bertingkat ---

router.get("/me/milestones", requireAuth, async (req: AuthedRequest, res) => {
  const page = await prisma.donationPage.findFirst({ where: { userId: req.userId } });
  if (!page) return res.status(404).json({ error: "Halaman tidak ditemukan" });

  const milestones = await prisma.milestone.findMany({
    where: { donationPageId: page.id },
    orderBy: { targetAmount: "asc" },
  });

  res.json(milestones);
});

router.post("/me/milestones", requireAuth, async (req: AuthedRequest, res) => {
  const { title, targetAmount } = req.body as { title: string; targetAmount: number };

  if (!title || !targetAmount || targetAmount < 1000) {
    return res.status(400).json({ error: "Judul dan target minimal Rp1.000 wajib diisi" });
  }

  const page = await prisma.donationPage.findFirst({ where: { userId: req.userId } });
  if (!page) return res.status(404).json({ error: "Halaman tidak ditemukan" });

  const milestone = await prisma.milestone.create({
    data: { donationPageId: page.id, title, targetAmount: Math.round(targetAmount) },
  });

  res.status(201).json(milestone);
});

router.delete("/me/milestones/:id", requireAuth, async (req: AuthedRequest, res) => {
  const page = await prisma.donationPage.findFirst({ where: { userId: req.userId } });
  if (!page) return res.status(404).json({ error: "Halaman tidak ditemukan" });

  await prisma.milestone.deleteMany({
    where: { id: req.params.id, donationPageId: page.id },
  });

  res.json({ deleted: true });
});

export default router;
