-- Correctie op 017: deze voorkeuren horen bij de al bestaande generieke
-- `notification_settings`-tabel (per user_id), niet bij `athlete_profiles` — 5 kolommen
-- die daar per ongeluk zijn toegevoegd in 017 blijven ongebruikt staan (DROP COLUMN is
-- een destructieve actie, hier bewust niet uitgevoerd op een reeds gemigreerde database).
-- `reminder_21h` (al aanwezig) dekt al 5.22 "Herinnering om 21:00".
ALTER TABLE `notification_settings`
  ADD COLUMN `after_training` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `new_schedule` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `calendar_sync_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `face_id_enabled` TINYINT(1) NOT NULL DEFAULT 1;
