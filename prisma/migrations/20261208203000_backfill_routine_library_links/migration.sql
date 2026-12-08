-- Issue #40: Safely backfill missing library FKs on routine blocks and warmup items.
-- Preserves all existing non-NULL FKs and only aligns seeded English sample names on GLOBAL templates.

-- Part A1: Strength aliases in seeded sample routines
WITH alias_map(alias_norm, lib_id) AS (
  VALUES
    ('pushups', 'ca93ff6d-927b-496b-9097-bfacccdc2b6a'::uuid),
    ('gobletsquat', 'f466f9fe-0bb6-4e85-b88a-f6b23d32ed90'::uuid),
    ('romaniandeadlift', '8376c8ce-1c0f-46fd-ac26-889766a17f39'::uuid)
)
UPDATE plan_strength_exercise AS t
SET
  exercise_library_id = lib.id,
  display_name = CASE
    WHEN pt.scope = 'GLOBAL'
      AND pt.id IN ('00000072-0001-0000-0000-000000000001'::uuid, '00000072-0002-0000-0000-000000000002'::uuid)
      THEN lib.name
    ELSE t.display_name
  END
FROM plan_day d
JOIN plan_template pt ON pt.id = d.template_id
JOIN alias_map m ON true
JOIN exercise lib ON lib.id = m.lib_id AND lib.archived_at IS NULL
WHERE t.day_id = d.id
  AND t.archived_at IS NULL
  AND t.exercise_library_id IS NULL
  AND normalize_search(t.display_name) = m.alias_norm;

-- Part A2: Cardio aliases in seeded sample routines
WITH alias_map(alias_norm, lib_id) AS (
  VALUES
    ('treadmillrun', '27204d4f-5264-4b6c-bc2e-b8a790376667'::uuid),
    ('bikeintervals', '2f450bdd-6271-464f-8ceb-cb8f0d04fcc6'::uuid)
)
UPDATE plan_cardio_block AS t
SET
  cardio_method_library_id = lib.id,
  display_name = CASE
    WHEN pt.scope = 'GLOBAL'
      AND pt.id IN ('00000072-0001-0000-0000-000000000001'::uuid, '00000072-0002-0000-0000-000000000002'::uuid)
      THEN lib.name
    ELSE t.display_name
  END
FROM plan_day d
JOIN plan_template pt ON pt.id = d.template_id
JOIN alias_map m ON true
JOIN cardio_method lib ON lib.id = m.lib_id AND lib.archived_at IS NULL
WHERE t.day_id = d.id
  AND t.archived_at IS NULL
  AND t.cardio_method_library_id IS NULL
  AND normalize_search(t.display_name) = m.alias_norm;

-- Part A3: Plio aliases in seeded sample routines
WITH alias_map(alias_norm, lib_id) AS (
  VALUES
    ('boxjumps', 'c30b1f8d-b91d-4fbd-9ba5-e01b104771bc'::uuid)
)
UPDATE plan_plio_block AS t
SET
  plio_exercise_library_id = lib.id,
  display_name = CASE
    WHEN pt.scope = 'GLOBAL'
      AND pt.id IN ('00000072-0001-0000-0000-000000000001'::uuid, '00000072-0002-0000-0000-000000000002'::uuid)
      THEN lib.name
    ELSE t.display_name
  END
FROM plan_day d
JOIN plan_template pt ON pt.id = d.template_id
JOIN alias_map m ON true
JOIN plio_exercise lib ON lib.id = m.lib_id AND lib.archived_at IS NULL
WHERE t.day_id = d.id
  AND t.archived_at IS NULL
  AND t.plio_exercise_library_id IS NULL
  AND normalize_search(t.display_name) = m.alias_norm;

-- Part A4: Mobility aliases in seeded sample routines
WITH alias_map(alias_norm, lib_id) AS (
  VALUES
    ('dynamicstretching', 'b2c3d4e5-0002-4000-8000-000000000009'::uuid),
    ('hipopenerflow', 'b2c3d4e5-0002-4000-8000-000000000004'::uuid),
    ('yogaflow', 'b2c3d4e5-0002-4000-8000-000000000014'::uuid)
)
UPDATE plan_mobility_block AS t
SET
  mobility_exercise_library_id = lib.id,
  display_name = CASE
    WHEN pt.scope = 'GLOBAL'
      AND pt.id IN ('00000072-0001-0000-0000-000000000001'::uuid, '00000072-0002-0000-0000-000000000002'::uuid)
      THEN lib.name
    ELSE t.display_name
  END
FROM plan_day d
JOIN plan_template pt ON pt.id = d.template_id
JOIN alias_map m ON true
JOIN mobility_exercise lib ON lib.id = m.lib_id AND lib.archived_at IS NULL
WHERE t.day_id = d.id
  AND t.archived_at IS NULL
  AND t.mobility_exercise_library_id IS NULL
  AND normalize_search(t.display_name) = m.alias_norm;

-- Part A5: Sport aliases in seeded sample routines
WITH alias_map(alias_norm, lib_id) AS (
  VALUES
    ('basketball', 'c3d4e5f6-0003-4000-8000-000000000002'::uuid),
    ('swimming', 'c3d4e5f6-0003-4000-8000-000000000004'::uuid)
)
UPDATE plan_sport_block AS t
SET
  sport_library_id = lib.id,
  display_name = CASE
    WHEN pt.scope = 'GLOBAL'
      AND pt.id IN ('00000072-0001-0000-0000-000000000001'::uuid, '00000072-0002-0000-0000-000000000002'::uuid)
      THEN lib.name
    ELSE t.display_name
  END
FROM plan_day d
JOIN plan_template pt ON pt.id = d.template_id
JOIN alias_map m ON true
JOIN sport lib ON lib.id = m.lib_id AND lib.archived_at IS NULL
WHERE t.day_id = d.id
  AND t.archived_at IS NULL
  AND t.sport_library_id IS NULL
  AND normalize_search(t.display_name) = m.alias_norm;

-- Part B1: Exact normalized name backfill for plan_strength_exercise
UPDATE plan_strength_exercise AS t
SET exercise_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM exercise lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM plan_strength_exercise ti
  JOIN plan_day d ON d.id = ti.day_id
  JOIN plan_template pt ON pt.id = d.template_id
  WHERE ti.archived_at IS NULL AND ti.exercise_library_id IS NULL AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

-- Part B2: Exact normalized name backfill for plan_cardio_block
UPDATE plan_cardio_block AS t
SET cardio_method_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM cardio_method lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM plan_cardio_block ti
  JOIN plan_day d ON d.id = ti.day_id
  JOIN plan_template pt ON pt.id = d.template_id
  WHERE ti.archived_at IS NULL AND ti.cardio_method_library_id IS NULL AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

-- Part B3: Exact normalized name backfill for plan_plio_block
UPDATE plan_plio_block AS t
SET plio_exercise_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM plio_exercise lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM plan_plio_block ti
  JOIN plan_day d ON d.id = ti.day_id
  JOIN plan_template pt ON pt.id = d.template_id
  WHERE ti.archived_at IS NULL AND ti.plio_exercise_library_id IS NULL AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

-- Part B4: Exact normalized name backfill for plan_isometric_block
UPDATE plan_isometric_block AS t
SET isometric_exercise_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM isometric_exercise lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM plan_isometric_block ti
  JOIN plan_day d ON d.id = ti.day_id
  JOIN plan_template pt ON pt.id = d.template_id
  WHERE ti.archived_at IS NULL AND ti.isometric_exercise_library_id IS NULL AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

-- Part B5: Exact normalized name backfill for plan_mobility_block
UPDATE plan_mobility_block AS t
SET mobility_exercise_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM mobility_exercise lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM plan_mobility_block ti
  JOIN plan_day d ON d.id = ti.day_id
  JOIN plan_template pt ON pt.id = d.template_id
  WHERE ti.archived_at IS NULL AND ti.mobility_exercise_library_id IS NULL AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

-- Part B6: Exact normalized name backfill for plan_sport_block
UPDATE plan_sport_block AS t
SET sport_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM sport lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND pt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = pt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM plan_sport_block ti
  JOIN plan_day d ON d.id = ti.day_id
  JOIN plan_template pt ON pt.id = d.template_id
  WHERE ti.archived_at IS NULL AND ti.sport_library_id IS NULL AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

-- Part C: Exact normalized name backfill for warmup_template_item (unlinked rows across all 6 kinds)
UPDATE warmup_template_item AS t
SET exercise_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM exercise lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM warmup_template_item ti
  JOIN warmup_template wt ON wt.id = ti.template_id
  WHERE ti.archived_at IS NULL AND ti.block_type = 'strength'
    AND ti.exercise_library_id IS NULL AND ti.cardio_method_library_id IS NULL AND ti.plio_exercise_library_id IS NULL
    AND ti.mobility_exercise_library_id IS NULL AND ti.isometric_exercise_library_id IS NULL AND ti.sport_library_id IS NULL
    AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

UPDATE warmup_template_item AS t
SET cardio_method_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM cardio_method lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM warmup_template_item ti
  JOIN warmup_template wt ON wt.id = ti.template_id
  WHERE ti.archived_at IS NULL AND ti.block_type = 'cardio'
    AND ti.exercise_library_id IS NULL AND ti.cardio_method_library_id IS NULL AND ti.plio_exercise_library_id IS NULL
    AND ti.mobility_exercise_library_id IS NULL AND ti.isometric_exercise_library_id IS NULL AND ti.sport_library_id IS NULL
    AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

UPDATE warmup_template_item AS t
SET plio_exercise_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM plio_exercise lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM warmup_template_item ti
  JOIN warmup_template wt ON wt.id = ti.template_id
  WHERE ti.archived_at IS NULL AND ti.block_type = 'plio'
    AND ti.exercise_library_id IS NULL AND ti.cardio_method_library_id IS NULL AND ti.plio_exercise_library_id IS NULL
    AND ti.mobility_exercise_library_id IS NULL AND ti.isometric_exercise_library_id IS NULL AND ti.sport_library_id IS NULL
    AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

UPDATE warmup_template_item AS t
SET mobility_exercise_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM mobility_exercise lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM warmup_template_item ti
  JOIN warmup_template wt ON wt.id = ti.template_id
  WHERE ti.archived_at IS NULL AND ti.block_type = 'mobility'
    AND ti.exercise_library_id IS NULL AND ti.cardio_method_library_id IS NULL AND ti.plio_exercise_library_id IS NULL
    AND ti.mobility_exercise_library_id IS NULL AND ti.isometric_exercise_library_id IS NULL AND ti.sport_library_id IS NULL
    AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

UPDATE warmup_template_item AS t
SET isometric_exercise_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM isometric_exercise lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM warmup_template_item ti
  JOIN warmup_template wt ON wt.id = ti.template_id
  WHERE ti.archived_at IS NULL AND ti.block_type = 'isometric'
    AND ti.exercise_library_id IS NULL AND ti.cardio_method_library_id IS NULL AND ti.plio_exercise_library_id IS NULL
    AND ti.mobility_exercise_library_id IS NULL AND ti.isometric_exercise_library_id IS NULL AND ti.sport_library_id IS NULL
    AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;

UPDATE warmup_template_item AS t
SET sport_library_id = m.lib_id
FROM (
  SELECT ti.id AS target_id,
    (
      SELECT lib.id
      FROM sport lib
      WHERE lib.archived_at IS NULL
        AND (lib.scope = 'GLOBAL' OR (lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id))
        AND normalize_search(lib.name) = normalize_search(ti.display_name)
      ORDER BY CASE WHEN lib.scope = 'COACH' AND wt.coach_membership_id IS NOT NULL AND lib.coach_membership_id = wt.coach_membership_id THEN 0 ELSE 1 END, lib.id ASC
      LIMIT 1
    ) AS lib_id
  FROM warmup_template_item ti
  JOIN warmup_template wt ON wt.id = ti.template_id
  WHERE ti.archived_at IS NULL AND ti.block_type = 'sport'
    AND ti.exercise_library_id IS NULL AND ti.cardio_method_library_id IS NULL AND ti.plio_exercise_library_id IS NULL
    AND ti.mobility_exercise_library_id IS NULL AND ti.isometric_exercise_library_id IS NULL AND ti.sport_library_id IS NULL
    AND normalize_search(ti.display_name) <> ''
) AS m
WHERE t.id = m.target_id AND m.lib_id IS NOT NULL;
