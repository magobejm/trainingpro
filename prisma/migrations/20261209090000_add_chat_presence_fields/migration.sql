-- Issue #25: Add additive chat presence columns for both OrganizationMember (coach) and Client (client)

ALTER TABLE "organization_member"
  ADD COLUMN IF NOT EXISTS "last_active_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "show_online_status" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "client"
  ADD COLUMN IF NOT EXISTS "last_active_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "show_online_status" BOOLEAN NOT NULL DEFAULT true;
