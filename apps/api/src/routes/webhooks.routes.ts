import { Router } from "express";
import crypto from "crypto";
import { prisma } from "../utils/prisma";
import { getIO } from "../realtime";

const router = Router();

// Midtrans mengirim notifikasi server-to-server ke sini setiap ada perubahan status transaksi
router.post("/midtrans", async (req, res) => {
  const payload = req.body;

  // Log mentah dulu untuk audit, apapun hasilnya
  await prisma.webhookLog.create({
    data: { provider: "midtrans", rawPayload: payload, donationId: payload.order_id },
  });

  // WAJIB: verifikasi signature supaya payload tidak dipalsukan orang lain
  const expectedSignature = crypto
    .createHash("sha512")
    .update(
      payload.order_id +
        payload.status_code +
        payload.gross_amount +
        process.env.MIDTRANS_SERVER_KEY
    )
    .digest("hex");

  if (expectedSignature !== payload.signature_key) {
    return res.status(403).json({ error: "Signature tidak valid" });
  }

  const donation = await prisma.donation.findUnique({ where: { id: payload.order_id } });
  if (!donation) return res.status(404).json({ error: "Donasi tidak ditemukan" });

  // Idempotency: kalau sudah PAID sebelumnya, jangan proses ulang (hindari saldo dobel)
  if (donation.status === "PAID") {
    return res.status(200).json({ message: "Sudah diproses sebelumnya" });
  }

  const isSuccess =
    payload.transaction_status === "settlement" || payload.transaction_status === "capture";
  const isFailed = ["deny", "cancel", "expire"].includes(payload.transaction_status);

  if (isSuccess) {
    await prisma.$transaction(async (tx) => {
      await tx.donation.update({
        where: { id: donation.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          paymentMethod: mapPaymentType(payload.payment_type),
        },
      });

      await tx.donationPage.update({
        where: { id: donation.donationPageId },
        data: { currentAmount: { increment: donation.amount } },
      });

      const page = await tx.donationPage.findUnique({ where: { id: donation.donationPageId } });
      await tx.wallet.upsert({
        where: { userId: page!.userId },
        create: { userId: page!.userId, balance: donation.netAmount },
        update: { balance: { increment: donation.netAmount } },
      });
    });

    // Kirim event realtime ke overlay OBS kreator
    const page = await prisma.donationPage.findUnique({
      where: { id: donation.donationPageId },
      include: { user: true },
    });
    if (page) {
      getIO().to(`overlay:${page.overlayToken}`).emit("new_donation", {
        donorName: donation.isAnonymous ? "Hamba Allah" : donation.donorName || "Donatur",
        amount: donation.amount,
        message: donation.message,
        mediaUrl: donation.mediaUrl,
        voiceNoteUrl: donation.voiceNoteUrl,
      });
    }
  } else if (isFailed) {
    await prisma.donation.update({
      where: { id: donation.id },
      data: { status: payload.transaction_status === "expire" ? "EXPIRED" : "FAILED" },
    });
  }

  res.status(200).json({ received: true });
});

function mapPaymentType(type: string) {
  if (type === "qris") return "QRIS";
  if (type === "bank_transfer") return "VA";
  if (type === "gopay" || type === "shopeepay") return "EWALLET";
  if (type === "credit_card") return "CARD";
  return null;
}

export default router;
