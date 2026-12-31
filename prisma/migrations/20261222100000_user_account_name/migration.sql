-- Additive only: the account can now keep the person's name.
ALTER TABLE "user_account" ADD COLUMN "first_name" VARCHAR(80);
ALTER TABLE "user_account" ADD COLUMN "last_name" VARCHAR(80);
