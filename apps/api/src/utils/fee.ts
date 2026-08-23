// Nominal selalu dalam integer rupiah (bukan float) untuk menghindari floating point error
export function calculateFee(amount: number) {
  const feePercent = Number(process.env.PLATFORM_FEE_PERCENT ?? 5);
  const platformFee = Math.round((amount * feePercent) / 100);
  const netAmount = amount - platformFee;
  return { platformFee, netAmount };
}
