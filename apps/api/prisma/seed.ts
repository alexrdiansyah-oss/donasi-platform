import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL || "admin@kirimi.id";
  const password = process.env.ADMIN_PASSWORD || "admin12345";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin dengan email ${email} sudah ada, dilewati.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      username: "admin",
      email,
      passwordHash,
      displayName: "Admin",
      role: "ADMIN",
    },
  });

  console.log(`Akun admin dibuat -> email: ${email} | password: ${password}`);
  console.log("Segera login dan ganti password ini.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
