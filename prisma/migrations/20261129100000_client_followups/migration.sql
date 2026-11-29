CREATE TABLE "client_followup" (
  "id" UUID NOT NULL,
  "client_id" UUID NOT NULL,
  "coach_membership_id" UUID NOT NULL,
  "due_date" DATE NOT NULL,
  "note" VARCHAR(500) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMPTZ(6),
  CONSTRAINT "client_followup_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "client_followup_client_fkey" FOREIGN KEY ("client_id") REFERENCES "client"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "client_followup_coach_fkey" FOREIGN KEY ("coach_membership_id") REFERENCES "organization_member"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "idx_client_followup_coach_due" ON "client_followup"("coach_membership_id", "completed_at", "due_date");
CREATE INDEX "idx_client_followup_client_due" ON "client_followup"("client_id", "completed_at", "due_date");
