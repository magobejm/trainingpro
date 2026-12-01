DROP INDEX "uq_wearable_activity_source_external";

CREATE UNIQUE INDEX "uq_wearable_activity_client_source_external"
  ON "wearable_activity"("client_id", "source", "external_id");
