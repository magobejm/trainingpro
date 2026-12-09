-- Issue #7: Add 29 missing additive indexes for library FKs, warmups, sessions, notifications, calendar, meals, and metrics

CREATE INDEX IF NOT EXISTS "idx_warmup_item_exercise_library" ON "warmup_template_item"("exercise_library_id");
CREATE INDEX IF NOT EXISTS "idx_warmup_item_cardio_library" ON "warmup_template_item"("cardio_method_library_id");
CREATE INDEX IF NOT EXISTS "idx_warmup_item_plio_library" ON "warmup_template_item"("plio_exercise_library_id");
CREATE INDEX IF NOT EXISTS "idx_warmup_item_mobility_library" ON "warmup_template_item"("mobility_exercise_library_id");
CREATE INDEX IF NOT EXISTS "idx_warmup_item_isometric_library" ON "warmup_template_item"("isometric_exercise_library_id");
CREATE INDEX IF NOT EXISTS "idx_warmup_item_sport_library" ON "warmup_template_item"("sport_library_id");

CREATE INDEX IF NOT EXISTS "idx_plan_day_warmup_template" ON "plan_day_warmup"("warmup_template_id");

CREATE INDEX IF NOT EXISTS "idx_plan_strength_exercise_library" ON "plan_strength_exercise"("exercise_library_id");
CREATE INDEX IF NOT EXISTS "idx_plan_cardio_block_library" ON "plan_cardio_block"("cardio_method_library_id");
CREATE INDEX IF NOT EXISTS "idx_plan_plio_block_library" ON "plan_plio_block"("plio_exercise_library_id");
CREATE INDEX IF NOT EXISTS "idx_plan_mobility_block_library" ON "plan_mobility_block"("mobility_exercise_library_id");
CREATE INDEX IF NOT EXISTS "idx_plan_sport_block_library" ON "plan_sport_block"("sport_library_id");
CREATE INDEX IF NOT EXISTS "idx_plan_isometric_block_library" ON "plan_isometric_block"("isometric_exercise_library_id");

CREATE INDEX IF NOT EXISTS "idx_session_source_template" ON "session_instance"("source_template_id");
CREATE INDEX IF NOT EXISTS "idx_session_plan_day" ON "session_instance"("plan_day_id");
CREATE INDEX IF NOT EXISTS "idx_session_date_status" ON "session_instance"("session_date", "status");

CREATE INDEX IF NOT EXISTS "idx_session_strength_source_exercise" ON "session_strength_item"("source_exercise_id");
CREATE INDEX IF NOT EXISTS "idx_session_cardio_source_block" ON "session_cardio_block"("source_cardio_block_id");
CREATE INDEX IF NOT EXISTS "idx_session_cardio_source_method" ON "session_cardio_block"("source_cardio_method_id");
CREATE INDEX IF NOT EXISTS "idx_session_plio_source_exercise" ON "session_plio_block"("source_plio_exercise_id");
CREATE INDEX IF NOT EXISTS "idx_session_mobility_source_exercise" ON "session_mobility_block"("source_mobility_exercise_id");
CREATE INDEX IF NOT EXISTS "idx_session_isometric_source_exercise" ON "session_isometric_block"("source_isometric_exercise_id");
CREATE INDEX IF NOT EXISTS "idx_session_sport_source_sport" ON "session_sport_block"("source_sport_id");

CREATE INDEX IF NOT EXISTS "idx_weekly_report_coach_reviewed" ON "weekly_report"("coach_membership_id", "reviewed_at");

CREATE INDEX IF NOT EXISTS "idx_notification_event_processed_at" ON "notification_event_log"("processed_at");
CREATE INDEX IF NOT EXISTS "idx_notification_delivery_status_updated" ON "notification_delivery"("status", "updated_at");

CREATE INDEX IF NOT EXISTS "idx_calendar_event_plan_day" ON "calendar_event"("plan_day_id");

CREATE INDEX IF NOT EXISTS "idx_meal_ingredient_food" ON "meal_ingredient"("food_id");

CREATE INDEX IF NOT EXISTS "idx_client_physical_test_result_client_test" ON "client_physical_test_result"("client_physical_test_id");
