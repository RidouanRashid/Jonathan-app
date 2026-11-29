-- Verrijkt het schemaformaat met wat secties 2/3 van Figma daadwerkelijk laten zien
-- (zie commit-boodschap): gestructureerde intensiteit (type+waarde), sets/herhalingen,
-- bloktypes, contractievorm, per-atleet aanpas-tags, en instant-accept groepslinks.
-- Let op: chat blijft altijd 1-op-1 (zie 3.13 — "geen groepschat"); daarom geen wijziging
-- aan `chats` nodig, de fan-out naar een groep gebeurt in de applicatielaag.

ALTER TABLE `coach_profiles`
  ADD COLUMN `visibility` ENUM('iedereen', 'eigen_club', 'met_code') NOT NULL DEFAULT 'eigen_club' AFTER `code`;

CREATE TABLE IF NOT EXISTS `group_join_links` (
  `group_id` INT UNSIGNED NOT NULL PRIMARY KEY,
  `code` VARCHAR(20) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_group_join_links_code` (`code`),
  CONSTRAINT `fk_group_join_links_group` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE `blocks`
  ADD COLUMN `block_type` ENUM('baan', 'kracht', 'warming_up', 'notitie') NOT NULL DEFAULT 'baan' AFTER `title`,
  ADD COLUMN `strength_goal` VARCHAR(50) NULL AFTER `block_type`,
  ADD COLUMN `subtitle` VARCHAR(255) NULL AFTER `strength_goal`;

-- UI-label "Doel"; veldnamen blijven Engels (code-conventie). intensity_type: tijd/%1RM/kg/RPE.
ALTER TABLE `exercises`
  ADD COLUMN `sets` SMALLINT UNSIGNED NULL AFTER `series_mode`,
  ADD COLUMN `reps` VARCHAR(50) NULL AFTER `sets`,
  ADD COLUMN `intensity_type` ENUM('time', 'percentage_1rm', 'kg', 'rpe') NULL AFTER `reps`,
  ADD COLUMN `intensity_value` VARCHAR(50) NULL AFTER `intensity_type`,
  ADD COLUMN `contraction_types` VARCHAR(100) NULL AFTER `intensity_value`;

ALTER TABLE `schema_rows`
  ADD COLUMN `reps` VARCHAR(50) NULL AFTER `series_label`,
  ADD COLUMN `intensity_value` VARCHAR(50) NULL AFTER `intensity`;

ALTER TABLE `trainings`
  ADD COLUMN `end_time_estimate` TIME NULL AFTER `training_time`,
  ADD COLUMN `note_for_athletes` TEXT NULL AFTER `template_name`,
  ADD COLUMN `source_upload_id` INT UNSIGNED NULL AFTER `note_for_athletes`,
  ADD COLUMN `source_template_id` INT UNSIGNED NULL AFTER `source_upload_id`,
  ADD COLUMN `publish_at` DATETIME NULL AFTER `source_template_id`,
  ADD COLUMN `notify_athletes` TINYINT(1) NOT NULL DEFAULT 1 AFTER `publish_at`,
  ADD COLUMN `cancel_reason` VARCHAR(100) NULL AFTER `notify_athletes`,
  ADD COLUMN `cancel_message` TEXT NULL AFTER `cancel_reason`,
  ADD CONSTRAINT `fk_trainings_template` FOREIGN KEY (`source_template_id`) REFERENCES `trainings` (`id`) ON DELETE SET NULL;

-- 2.17 "Aanpassen voor één atleet": tag + optionele toelichting per override.
ALTER TABLE `assignment_overrides`
  ADD COLUMN `action` ENUM('overgeslagen', 'vervangen', 'minder_volume', 'opmerking', 'nieuw') NULL AFTER `schema_row_id`,
  ADD COLUMN `note` TEXT NULL AFTER `rest`;

ALTER TABLE `uploads`
  ADD COLUMN `total_weeks` SMALLINT UNSIGNED NULL AFTER `status`,
  ADD COLUMN `total_trainings` SMALLINT UNSIGNED NULL AFTER `total_weeks`;

ALTER TABLE `trainings`
  ADD CONSTRAINT `fk_trainings_upload` FOREIGN KEY (`source_upload_id`) REFERENCES `uploads` (`id`) ON DELETE SET NULL;

ALTER TABLE `notification_settings`
  ADD COLUMN `complaint_alerts` TINYINT(1) NOT NULL DEFAULT 1 AFTER `daily_summary`;
