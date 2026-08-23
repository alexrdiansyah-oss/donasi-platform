import { Router } from "express";
import { prisma } from "../utils/prisma";

const router = Router();

// Dipanggil oleh halaman overlay (yang dipasang di OBS) untuk ambil info dasar + validasi token
router.get("/:token", async (req, res) => {
  const page = await prisma.donationPage.findUnique({
    where: { overlayToken: req.params.token },
    select: {
      alertDuration: true,
      user: { select: { displayName: true, isSuspended: true } },
    },
  });

  if (!page || page.user.isSuspended) {
    return res.status(404).json({ error: "Link overlay tidak valid" });
  }

  res.json({ displayName: page.user.displayName, alertDuration: page.alertDuration });
});

export default router;
