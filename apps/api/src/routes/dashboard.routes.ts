import { Router } from "express";
import { prisma } from "../utils/prisma";
import { requireAuth, AuthedRequest } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAuth);

router.get("/summary", async (req: AuthedRequest, res) => {
  const wallet = await prisma.wallet.findUnique({ where: { userId: req.userId } });
  const page = await prisma.donationPage.findFirst({ where: { userId: req.userId } });

  const donationCount = page
    ? await prisma.donation.count({ where: { donationPageId: page.id, status: "PAID" } })
    : 0;

  res.json({
    balance: wallet?.balance ?? 0,
    totalCollected: page?.currentAmount ?? 0,
    donationCount,
  });
});

router.get("/donations", async (req: AuthedRequest, res) => {
  const page = req.query.page ? Number(req.query.page) : 1;
  const pageSize = 20;

  const donationPage = await prisma.donationPage.findFirst({ where: { userId: req.userId } });
  if (!donationPage) return res.json({ data: [], total: 0 });

  const [data, total] = await Promise.all([
    prisma.donation.findMany({
      where: { donationPageId: donationPage.id, status: "PAID" },
      orderBy: { paidAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.donation.count({ where: { donationPageId: donationPage.id, status: "PAID" } }),
  ]);

  res.json({ data, total });
});

router.get("/wallet", async (req: AuthedRequest, res) => {
  const wallet = await prisma.wallet.findUnique({ where: { userId: req.userId } });
  res.json(wallet ?? { balance: 0 });
});

export default router;
