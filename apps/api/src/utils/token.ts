import crypto from "crypto";

// Dipakai sebagai token unik di URL overlay (/overlay/:token), lebih aman daripada pakai username
// karena tidak bisa ditebak orang lain dan bisa di-generate ulang kalau bocor.
export function generateOverlayToken() {
  return crypto.randomBytes(12).toString("hex");
}
