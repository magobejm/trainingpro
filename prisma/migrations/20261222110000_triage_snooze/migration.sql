-- Pendientes del centro de mando aplazados por el coach (#270). Solo añade.
CREATE TABLE public.triage_snooze (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  coach_membership_id UUID NOT NULL,
  client_id UUID NOT NULL,
  category VARCHAR(20) NOT NULL,
  item_key VARCHAR(64) NOT NULL,
  snoozed_until DATE NOT NULL,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  CONSTRAINT triage_snooze_pkey PRIMARY KEY (id),
  CONSTRAINT triage_snooze_coach_fkey FOREIGN KEY (coach_membership_id)
    REFERENCES public.organization_member (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT triage_snooze_client_fkey FOREIGN KEY (client_id)
    REFERENCES public.client (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX uq_triage_snooze_item ON public.triage_snooze (coach_membership_id, category, item_key);
CREATE INDEX idx_triage_snooze_client ON public.triage_snooze (client_id);

ALTER TABLE public.triage_snooze ENABLE ROW LEVEL SECURITY;
