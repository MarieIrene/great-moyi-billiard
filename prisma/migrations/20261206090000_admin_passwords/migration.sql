-- Admins can change their own password from the admin. Only a hash is stored.
CREATE TABLE "AdminLogin" (
    "slot" INTEGER NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminLogin_pkey" PRIMARY KEY ("slot")
);
