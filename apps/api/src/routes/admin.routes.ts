import { Router } from "express";
import { prisma } from "../utils/prisma";
import { requireAuth, requireAdmin, AuthedRequest } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAuth, requireAdmin);

// Ringkasan angka untuk halaman utama admin
router.get("/summary", async (_req, res) => {
  const [userCount, totalPaidAgg, pendingWithdrawals, activeCreators] = await Promise.all([
    prisma.user.count({ where: { role: "CREATOR" } }),
    prisma.donation.aggregate({ where: { status: "PAID" }, _sum: { amount: true }, _count: true }),
    prisma.withdrawal.count({ where: { status: "REQUESTED" } }),
    prisma.user.count({ where: { role: "CREATOR", isSuspended: false } }),
  ]);

  res.json({
    totalCreators: userCount,
    activeCreators,
    totalDonationAmount: totalPaidAgg._sum.amount ?? 0,
    totalDonationCount: totalPaidAgg._count,
    pendingWithdrawals,
  });
});

// Daftar semua kreator, dengan pencarian sederhana lewat ?q=
router.get("/users", async (req, res) => {
  const q = (req.query.q as string) || "";

  const users = await prisma.user.findMany({
    where: {
      role: "CREATOR",
      OR: q
        ? [
            { username: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { displayName: { contains: q, mode: "insensitive" } },
          ]
        : undefined,
    },
    select: {
      id: true,
      username: true,
      email: true,
      displayName: true,
      isSuspended: true,
      isVerified: true,
      createdAt: true,
      wallet: { select: { balance: true } },
      donationPages: { select: { currentAmount: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  res.json(users);
});

router.patch("/users/:id/suspend", async (req, res) => {
  const { suspend } = req.body as { suspend: boolean };

  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { isSuspended: Boolean(suspend) },
  });

  res.json({ id: user.id, isSuspended: user.isSuspended });
});

// Semua withdrawal lintas kreator, defaultnya yang REQUESTED dulu supaya gampang ditindaklanjuti
router.get("/withdrawals", async (req, res) => {
  const status = req.query.status as string | undefined;

  const withdrawals = await prisma.withdrawal.findMany({
    where: status ? { status: status as any } : undefined,
    include: { user: { select: { username: true, displayName: true } } },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  res.json(withdrawals);
});

router.patch("/withdrawals/:id/approve", async (req, res) => {
  const withdrawal = await prisma.withdrawal.findUnique({ where: { id: req.params.id } });
  if (!withdrawal) return res.status(404).json({ error: "Penarikan tidak ditemukan" });
  if (withdrawal.status !== "REQUESTED") {
    return res.status(400).json({ error: "Penarikan ini sudah diproses sebelumnya" });
  }

  // Di dunia nyata, di sinilah kamu panggil API disbursement (transfer bank) dari Midtrans/Xendit.
  // Untuk starter ini kita tandai selesai secara manual setelah admin transfer sendiri.
  const updated = await prisma.withdrawal.update({
    where: { id: req.params.id },
    data: { status: "COMPLETED", processedAt: new Date() },
  });

  res.json(updated);
});

router.patch("/withdrawals/:id/reject", async (req, res) => {
  const withdrawal = await prisma.withdrawal.findUnique({ where: { id: req.params.id } });
  if (!withdrawal) return res.status(404).json({ error: "Penarikan tidak ditemukan" });
  if (withdrawal.status !== "REQUESTED") {
    return res.status(400).json({ error: "Penarikan ini sudah diproses sebelumnya" });
  }

  // Kembalikan saldo ke wallet kreator karena ditolak
  const updated = await prisma.$transaction(async (tx) => {
    await tx.wallet.update({
      where: { userId: withdrawal.userId },
      data: { balance: { increment: withdrawal.amount } },
    });
    return tx.withdrawal.update({
      where: { id: req.params.id },
      data: { status: "REJECTED", processedAt: new Date() },
    });
  });

  res.json(updated);
});

export default router;
