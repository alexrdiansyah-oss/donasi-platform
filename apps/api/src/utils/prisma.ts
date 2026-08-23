import { PrismaClient } from "@prisma/client";

// Singleton pattern supaya tidak buat banyak koneksi database saat hot-reload
export const prisma = new PrismaClient();
