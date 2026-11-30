-- Sectie 5 (atleet): 5.22 Instellingen, 5.20 Privacy ("opslaan van mijn klachten"),
-- 5.12/5.15 PR-categorie (lopen/kracht, voor het gegroepeerde PR-overzicht).

-- Meldingen/agenda/beveiliging-toggles zijn, net als de coach-kant (CoachProfile
-- complaint_alerts/daily_summary), alleen bewaarde voorkeuren — de echte pushmeldingen
-- blijven fase 2 (zie CompletionController::sendReminders).
ALTER TABLE `athlete_profiles`
  ADD COLUMN `notify_completion_reminder` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `notify_evening_reminder` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `notify_new_schedule` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `calendar_sync_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `face_id_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `store_complaints` TINYINT(1) NOT NULL DEFAULT 1;

ALTER TABLE `prs`
  ADD COLUMN `category` ENUM('lopen', 'kracht') NULL AFTER `exercise_name`;
