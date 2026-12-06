-- Customers can reset their password with a code sent by SMS, as well as with a link.
ALTER TABLE "PasswordReset" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'link';
ALTER TABLE "PasswordReset" ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0;
