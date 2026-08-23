import { Router } from "express";
import { z } from "zod";
import { prisma } from "../utils/prisma";
import { requireAuth, AuthedRequest } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAuth);

const MIN_WITHDRAWAL = 50000;

const withdrawSchema = z.object({
  amount: z.number().int().min(MIN_WITHDRAWAL, `Minimal penarikan Rp${MIN_WITHDRAWAL.toLocaleString("id-ID")}`),
});

router.post("/", async (req: AuthedRequest, res) => {
  const parsed = withdrawSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  const wallet = await prisma.wallet.findUnique({ where: { userId: req.userId } });

  if (!user?.bankAccountNumber || !user?.bankName) {
    return res.status(400).json({ error: "Lengkapi data rekening bank di profil terlebih dahulu" });
  }
  if (!wallet || wallet.balance < parsed.data.amount) {
    return res.status(400).json({ error: "Saldo tidak mencukupi" });
  }

  const withdrawal = await prisma.$transaction(async (tx) => {
    await tx.wallet.update({
      where: { userId: req.userId },
      data: { balance: { decrement: parsed.data.amount } },
    });

    return tx.withdrawal.create({
      data: {
        userId: req.userId as string,
        amount: parsed.data.amount,
        status: "REQUESTED",
        bankAccountSnapshot: { bankName: user.bankName, accountNumber: user.bankAccountNumber },
      },
    });
  });

  res.status(201).json(withdrawal);
});

router.get("/", async (req: AuthedRequest, res) => {
  const withdrawals = await prisma.withdrawal.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: "desc" },
  });
  res.json(withdrawals);
});

export default router;
