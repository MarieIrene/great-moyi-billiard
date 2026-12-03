import { PrismaClient } from "@prisma/client";

// One database connection pool for the whole app. It is kept on globalThis because
// Next.js reloads modules during development, which would otherwise open a new pool each time.
export const prisma = (globalThis.__moyiPrisma ??= new PrismaClient());
