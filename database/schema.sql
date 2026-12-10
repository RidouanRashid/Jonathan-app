-- Coach Atleet — volledig schema (snapshot)
-- Gegenereerd uit de genummerde migraties in deze map. Voor een nieuwe database: draai liever
-- 'php database/migrate.php' (of '--test'), dat houdt bij welke migraties al zijn toegepast.

-- === 001_users.sql ===
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `avatar_path` VARCHAR(255) NULL,
  `birth_date` DATE NULL,
  `parent_email` VARCHAR(255) NULL,
  `parent_consent_at` DATETIME NULL,
  `health_data_consent_at` DATETIME NULL,
  `is_coach` TINYINT(1) NOT NULL DEFAULT 0,
  `is_athlete` TINYINT(1) NOT NULL DEFAULT 0,
  `active_role` ENUM('coach','athlete') NOT NULL DEFAULT 'athlete',
  `dark_mode` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deletion_requested_at` DATETIME NULL,
  `scheduled_purge_at` DATETIME NULL,
  UNIQUE KEY `uniq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `athlete_profiles` (
  `user_id` INT UNSIGNED NOT NULL PRIMARY KEY,
  `discipline` VARCHAR(255) NULL,
  CONSTRAINT `fk_athlete_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `coach_profiles` (
  `user_id` INT UNSIGNED NOT NULL PRIMARY KEY,
  `club_name` VARCHAR(255) NULL,
  CONSTRAINT `fk_coach_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 002_links_groups.sql ===
CREATE TABLE IF NOT EXISTS `groups` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `owner_coach_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `discipline` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_groups_owner` FOREIGN KEY (`owner_coach_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `group_coaches` (
  `group_id` INT UNSIGNED NOT NULL,
  `coach_id` INT UNSIGNED NOT NULL,
  `role_label` VARCHAR(100) NULL,
  PRIMARY KEY (`group_id`, `coach_id`),
  CONSTRAINT `fk_group_coaches_group` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_group_coaches_coach` FOREIGN KEY (`coach_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `group_members` (
  `group_id` INT UNSIGNED NOT NULL,
  `athlete_id` INT UNSIGNED NOT NULL,
  `joined_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`group_id`, `athlete_id`),
  CONSTRAINT `fk_group_members_group` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_group_members_athlete` FOREIGN KEY (`athlete_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `coach_athlete_links` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `coach_id` INT UNSIGNED NOT NULL,
  `athlete_id` INT UNSIGNED NOT NULL,
  `status` ENUM('pending', 'accepted', 'declined') NOT NULL DEFAULT 'pending',
  `initiated_by` ENUM('coach', 'athlete') NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `accepted_at` DATETIME NULL,
  UNIQUE KEY `uniq_coach_athlete` (`coach_id`, `athlete_id`),
  CONSTRAINT `fk_links_coach` FOREIGN KEY (`coach_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_links_athlete` FOREIGN KEY (`athlete_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `invites` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `coach_id` INT UNSIGNED NOT NULL,
  `group_id` INT UNSIGNED NULL,
  `code` VARCHAR(64) NOT NULL,
  `type` ENUM('code', 'link', 'qr') NOT NULL DEFAULT 'code',
  `expires_at` DATETIME NULL,
  `used_by_user_id` INT UNSIGNED NULL,
  `used_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_invites_code` (`code`),
  CONSTRAINT `fk_invites_coach` FOREIGN KEY (`coach_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_invites_group` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_invites_used_by` FOREIGN KEY (`used_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 003_trainings.sql ===
CREATE TABLE IF NOT EXISTS `trainings` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `created_by_coach_id` INT UNSIGNED NOT NULL,
  `group_id` INT UNSIGNED NULL,
  `title` VARCHAR(255) NOT NULL,
  `training_date` DATE NULL,
  `training_time` TIME NULL,
  `location` VARCHAR(255) NULL,
  `status` ENUM('concept', 'gepubliceerd', 'afgelast') NOT NULL DEFAULT 'concept',
  `is_template` TINYINT(1) NOT NULL DEFAULT 0,
  `template_name` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_trainings_coach` FOREIGN KEY (`created_by_coach_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_trainings_group` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `blocks` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `training_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `icon` VARCHAR(100) NULL,
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT `fk_blocks_training` FOREIGN KEY (`training_id`) REFERENCES `trainings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `exercises` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `block_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `series_mode` ENUM('gelijk', 'per_serie') NOT NULL DEFAULT 'gelijk',
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT `fk_exercises_block` FOREIGN KEY (`block_id`) REFERENCES `blocks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Kolomlabel in de UI is "Doel" (letterlijke Figma-tekst) — het veld heet in code/DB `intensity` (Engels).
CREATE TABLE IF NOT EXISTS `schema_rows` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `exercise_id` INT UNSIGNED NOT NULL,
  `series_label` VARCHAR(50) NULL,
  `volume` VARCHAR(100) NULL,
  `intensity` VARCHAR(100) NULL,
  `rest` VARCHAR(50) NULL,
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT `fk_schema_rows_exercise` FOREIGN KEY (`exercise_id`) REFERENCES `exercises` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `training_assignments` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `training_id` INT UNSIGNED NOT NULL,
  `athlete_id` INT UNSIGNED NOT NULL,
  `source` ENUM('group', 'individual', 'override') NOT NULL DEFAULT 'group',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_training_athlete` (`training_id`, `athlete_id`),
  CONSTRAINT `fk_assignments_training` FOREIGN KEY (`training_id`) REFERENCES `trainings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_assignments_athlete` FOREIGN KEY (`athlete_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `assignment_overrides` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `training_assignment_id` INT UNSIGNED NOT NULL,
  `schema_row_id` INT UNSIGNED NOT NULL,
  `volume` VARCHAR(100) NULL,
  `intensity` VARCHAR(100) NULL,
  `rest` VARCHAR(50) NULL,
  CONSTRAINT `fk_overrides_assignment` FOREIGN KEY (`training_assignment_id`) REFERENCES `training_assignments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_overrides_row` FOREIGN KEY (`schema_row_id`) REFERENCES `schema_rows` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 004_completions_complaints.sql ===
CREATE TABLE IF NOT EXISTS `completions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `training_id` INT UNSIGNED NOT NULL,
  `athlete_id` INT UNSIGNED NOT NULL,
  `status` ENUM('gedaan', 'deels', 'gestopt', 'niet_gedaan', 'afgemeld', 'niet_ingevuld') NOT NULL,
  `note` TEXT NULL,
  `perceived_effort` TINYINT UNSIGNED NULL,
  `source` ENUM('app', 'melding', 'widget') NOT NULL DEFAULT 'app',
  `submitted_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_training_athlete_completion` (`training_id`, `athlete_id`),
  CONSTRAINT `fk_completions_training` FOREIGN KEY (`training_id`) REFERENCES `trainings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_completions_athlete` FOREIGN KEY (`athlete_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `completion_results` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `completion_id` INT UNSIGNED NOT NULL,
  `schema_row_id` INT UNSIGNED NOT NULL,
  `result_value` VARCHAR(100) NULL,
  CONSTRAINT `fk_results_completion` FOREIGN KEY (`completion_id`) REFERENCES `completions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_results_row` FOREIGN KEY (`schema_row_id`) REFERENCES `schema_rows` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `complaints` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `athlete_id` INT UNSIGNED NOT NULL,
  `training_id` INT UNSIGNED NULL,
  `context` ENUM('vooraf', 'na_afloop') NOT NULL DEFAULT 'na_afloop',
  `body_location` VARCHAR(100) NOT NULL,
  `side` ENUM('links', 'rechts', 'n.v.t.') NOT NULL DEFAULT 'n.v.t.',
  `pain_level` TINYINT UNSIGNED NOT NULL,
  `onset` ENUM('plotseling', 'geleidelijk') NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_complaints_athlete` FOREIGN KEY (`athlete_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_complaints_training` FOREIGN KEY (`training_id`) REFERENCES `trainings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 005_prs_competitions.sql ===
CREATE TABLE IF NOT EXISTS `competitions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `athlete_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `competition_date` DATE NULL,
  `location` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_competitions_athlete` FOREIGN KEY (`athlete_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `prs` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `athlete_id` INT UNSIGNED NOT NULL,
  `exercise_name` VARCHAR(255) NOT NULL,
  `value` VARCHAR(100) NOT NULL,
  `achieved_at` DATE NULL,
  `competition_id` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_prs_athlete` FOREIGN KEY (`athlete_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_prs_competition` FOREIGN KEY (`competition_id`) REFERENCES `competitions` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 006_chat.sql ===
CREATE TABLE IF NOT EXISTS `chats` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `type` ENUM('direct', 'group') NOT NULL DEFAULT 'direct',
  `group_id` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_chats_group` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `chat_participants` (
  `chat_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`chat_id`, `user_id`),
  CONSTRAINT `fk_participants_chat` FOREIGN KEY (`chat_id`) REFERENCES `chats` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_participants_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `messages` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `chat_id` INT UNSIGNED NOT NULL,
  `sender_id` INT UNSIGNED NOT NULL,
  `body` TEXT NULL,
  `training_id` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_messages_chat` FOREIGN KEY (`chat_id`) REFERENCES `chats` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_messages_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_messages_training` FOREIGN KEY (`training_id`) REFERENCES `trainings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `message_reads` (
  `message_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `read_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`message_id`, `user_id`),
  CONSTRAINT `fk_reads_message` FOREIGN KEY (`message_id`) REFERENCES `messages` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reads_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `attachments` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `message_id` INT UNSIGNED NULL,
  `storage_path` VARCHAR(500) NOT NULL,
  `original_filename` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(100) NULL,
  `size_bytes` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_attachments_message` FOREIGN KEY (`message_id`) REFERENCES `messages` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 007_uploads.sql ===
CREATE TABLE IF NOT EXISTS `uploads` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `coach_id` INT UNSIGNED NOT NULL,
  `source_type` ENUM('excel', 'csv', 'pdf', 'foto') NOT NULL,
  `original_filename` VARCHAR(255) NOT NULL,
  `storage_path` VARCHAR(500) NOT NULL,
  `status` ENUM('verwerken', 'controleren', 'toegewezen', 'concept', 'mislukt') NOT NULL DEFAULT 'verwerken',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_uploads_coach` FOREIGN KEY (`coach_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- UI-label "Doel" — veldnaam blijft `parsed_intensity` (Engels), zie 003_trainings.sql.
CREATE TABLE IF NOT EXISTS `upload_rows` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `upload_id` INT UNSIGNED NOT NULL,
  `raw_data` JSON NULL,
  `parsed_date` DATE NULL,
  `parsed_time` TIME NULL,
  `parsed_exercise` VARCHAR(255) NULL,
  `parsed_volume` VARCHAR(100) NULL,
  `parsed_intensity` VARCHAR(100) NULL,
  `parsed_rest` VARCHAR(50) NULL,
  `needs_review` TINYINT(1) NOT NULL DEFAULT 0,
  `reviewed` TINYINT(1) NOT NULL DEFAULT 0,
  `assigned_training_id` INT UNSIGNED NULL,
  CONSTRAINT `fk_upload_rows_upload` FOREIGN KEY (`upload_id`) REFERENCES `uploads` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_upload_rows_training` FOREIGN KEY (`assigned_training_id`) REFERENCES `trainings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 008_push_notifications.sql ===
CREATE TABLE IF NOT EXISTS `push_subscriptions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `endpoint` VARCHAR(500) NOT NULL,
  `public_key` VARCHAR(255) NULL,
  `auth_token` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_push_subscriptions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `notification_settings` (
  `user_id` INT UNSIGNED NOT NULL PRIMARY KEY,
  `reminder_1h_before` TINYINT(1) NOT NULL DEFAULT 1,
  `reminder_21h` TINYINT(1) NOT NULL DEFAULT 1,
  `daily_summary` TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT `fk_notification_settings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 009_verification_tokens.sql ===
-- Eén generieke tokentabel voor e-mailflows: wachtwoord-reset en ouder/verzorger-toestemming
-- (zie CLAUDE.md: "Ouder/verzorger-toestemming... loopt via een e-mailflow").
CREATE TABLE IF NOT EXISTS `verification_tokens` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `type` ENUM('password_reset', 'parent_consent') NOT NULL,
  `token` VARCHAR(100) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_verification_tokens_token` (`token`),
  CONSTRAINT `fk_verification_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 010_coach_discovery.sql ===
-- Ondersteunt 4.1 (Coach zoeken: discipline-tags, coachcode) en 4.15 (Coach uitnodigen: persoonlijke link).
ALTER TABLE `coach_profiles`
  ADD COLUMN `disciplines` VARCHAR(255) NULL AFTER `club_name`,
  ADD COLUMN `code` VARCHAR(20) NULL AFTER `disciplines`,
  ADD UNIQUE KEY `uniq_coach_profiles_code` (`code`);

CREATE TABLE IF NOT EXISTS `athlete_invite_links` (
  `athlete_id` INT UNSIGNED NOT NULL PRIMARY KEY,
  `slug` VARCHAR(100) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_athlete_invite_links_slug` (`slug`),
  CONSTRAINT `fk_athlete_invite_links_athlete` FOREIGN KEY (`athlete_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 011_training_builder_and_groups.sql ===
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

-- === 012_groups_and_chat.sql ===
-- 3.10 "Groep beheren": standaardinstellingen per groep (herinnering afronden, melding bij klacht).
ALTER TABLE `groups`
  ADD COLUMN `reminder_enabled` TINYINT(1) NOT NULL DEFAULT 1 AFTER `discipline`,
  ADD COLUMN `complaint_notify_enabled` TINYINT(1) NOT NULL DEFAULT 1 AFTER `reminder_enabled`;

-- === 013_completion_acknowledgement.sql ===
-- 3.1 "Afrondingen": filter "Ongelezen" = coach heeft deze afronding nog niet bekeken/afgehandeld.
ALTER TABLE `completions`
  ADD COLUMN `acknowledged_at` DATETIME NULL AFTER `submitted_at`;

-- 3.3 "Klachtmelding": coach kan reageren; status van opvolging.
ALTER TABLE `complaints`
  ADD COLUMN `acknowledged_at` DATETIME NULL AFTER `created_at`;

-- === 014_upload_text_source.sql ===
-- 2.10 "Uploaden – bron kiezen" laat ook "Tekst plakken" zien (bv. uit WhatsApp), naast
-- Excel/CSV/PDF/foto — een vierde bron die niet in de oorspronkelijke opdracht stond maar
-- wel expliciet in Figma 0.1/2.10. Zie CLAUDE.md voor de scope-beslissing (gebruiker koos
-- voor volledige ondersteuning van alle bronnen, met lokale OCR).
ALTER TABLE `uploads`
  MODIFY COLUMN `source_type` ENUM('excel', 'csv', 'pdf', 'foto', 'tekst') NOT NULL;

-- === 015_athlete_signoff.sql ===
-- Sectie 4 (atleet — vóór de training): 4.9 Afmelden, 4.10 Klacht vooraf, 4.12 PR invullen.

-- 4.9 "Kun je niet (volledig) trainen?" — reden bij een afmelding (status='afgemeld' bestond al).
ALTER TABLE `completions`
  ADD COLUMN `signoff_reason` ENUM('ziek', 'kan_niet', 'later') NULL AFTER `status`,
  ADD COLUMN `late_minutes` SMALLINT UNSIGNED NULL AFTER `signoff_reason`;

-- 4.10 "Wat kun je wel?" — alleen ingevuld bij een klacht vooraf (context='vooraf').
ALTER TABLE `complaints`
  ADD COLUMN `capability` ENUM('alleen_kracht', 'alleen_loopwerk', 'niets') NULL AFTER `onset`;

-- 4.12 "Getest" vs "Geschat" (chip) — zegt hoe zeker de atleet van zijn PR-waarde is.
ALTER TABLE `prs`
  ADD COLUMN `is_estimated` TINYINT(1) NOT NULL DEFAULT 0 AFTER `value`;

-- === 016_afronden_flow.sql ===
-- 5.3 "Afronden - klachten": de "Soort"-chips in Figma zijn Plotseling / Stijfheid / Kramp /
-- Zeurend / Oude blessure / Weet ik niet (niet de eerder aangenomen Plotseling/Geleidelijk uit
-- de fase-0 inschatting). Kolom hernoemd van onset naar kind en optioneel gemaakt ("mag je
-- overslaan"). Coach-kant (3.3 Klachtmelding) toont dit label voortaan letterlijk.
ALTER TABLE `complaints`
  CHANGE COLUMN `onset` `kind` ENUM('plotseling', 'stijfheid', 'kramp', 'zeurend', 'oude_blessure', 'weet_niet') NULL;

-- 5.4/5.16: resultaat per schema-regel wordt opgeslagen/overschreven (afronden + latere wijziging),
-- dus een unieke sleutel i.p.v. losse inserts die zouden dupliceren.
ALTER TABLE `completion_results`
  ADD UNIQUE KEY `uniq_completion_row` (`completion_id`, `schema_row_id`);

-- === 017_athlete_settings.sql ===
-- Sectie 5 (atleet): 5.22 Instellingen, 5.20 Privacy ("opslaan van mijn klachten"),
-- 5.12/5.15 PR-categorie (lopen/kracht, voor het gegroepeerde PR-overzicht).
--
-- Meldingen/agenda/beveiliging-toggles zijn, net als de coach-kant (CoachProfile
-- complaint_alerts/daily_summary), alleen bewaarde voorkeuren — de echte pushmeldingen
-- blijven fase 2 (zie CompletionController::sendReminders). Let op: 5 van de kolommen
-- hieronder bleken achteraf beter op `notification_settings` te passen (zie 018) en
-- blijven hier ongebruikt staan — zie CLAUDE.md-incidentnotitie.
ALTER TABLE `athlete_profiles`
  ADD COLUMN `notify_completion_reminder` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `notify_evening_reminder` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `notify_new_schedule` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `calendar_sync_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `face_id_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `store_complaints` TINYINT(1) NOT NULL DEFAULT 1;

ALTER TABLE `prs`
  ADD COLUMN `category` ENUM('lopen', 'kracht') NULL AFTER `exercise_name`;

-- === 018_notification_settings_extra.sql ===
-- Correctie op 017: deze voorkeuren horen bij de al bestaande generieke
-- `notification_settings`-tabel (per user_id), niet bij `athlete_profiles`.
-- `reminder_21h` (al aanwezig) dekt al 5.22 "Herinnering om 21:00".
ALTER TABLE `notification_settings`
  ADD COLUMN `after_training` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `new_schedule` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `calendar_sync_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN `face_id_enabled` TINYINT(1) NOT NULL DEFAULT 1;

-- NB: 019_competitions.sql, 020_expected_effort.sql en 021_theme_preference.sql waren hier
-- nooit aan toegevoegd (bestaande drift, niet door deze sessie veroorzaakt) — niet met
-- terugwerkende kracht hersteld, alleen vanaf hier weer bijgehouden.

-- === 022_exercise_library.sql ===
-- 2.18/8.30 "Oefening kiezen": club-specifieke oefeningen die een coach toevoegt aan de
-- bibliotheek ("+ Nieuwe oefening voor de club"). De "Standaard" (globale) bibliotheek komt
-- bewust NIET uit deze tabel — CLAUDE.md verbiedt handmatig rijen toevoegen aan `coach-atleet`
-- buiten migraties/schema om, dus die vaste lijst staat als code-constante in
-- `api/src/Services/StandardExerciseLibrary.php`, net als andere vaste keuzelijsten elders in
-- de app (bv. `REASONS`/`STATUS_OPTIONS` in de frontend).
CREATE TABLE IF NOT EXISTS `exercise_library` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `category` ENUM('kracht', 'sprint', 'plyo', 'mobiliteit') NOT NULL,
  `added_by_coach_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_exercise_library_coach` FOREIGN KEY (`added_by_coach_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 023_login_lockout.sql ===
-- 1.13 "Inloggen – fout" (`247:2706`) / 8.29 (web): "Na 5 pogingen wacht je 15 minuten."
-- Geen bestaand mechanisme hiervoor — brute-force-bescherming op basis van mislukte
-- inlogpogingen per account.
ALTER TABLE `users`
  ADD COLUMN `failed_login_attempts` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN `locked_until` DATETIME NULL;


-- === 024_chat_moderation.sql ===
-- 5.27 "Melden of blokkeren" (`248:2850`) / 9.28 (web): een gesprek melden bij de
-- vertrouwenspersoon van de club, of de ander blokkeren in de chat. Geen bestaand
-- mechanisme hiervoor.
CREATE TABLE IF NOT EXISTS `chat_reports` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `chat_id` INT UNSIGNED NOT NULL,
  `reporter_id` INT UNSIGNED NOT NULL,
  `reported_user_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_chat_reports_chat` FOREIGN KEY (`chat_id`) REFERENCES `chats` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_chat_reports_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_chat_reports_reported` FOREIGN KEY (`reported_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Niet per-chat maar per-gebruikerspaar: blokkeren geldt los van welke chat je opent.
CREATE TABLE IF NOT EXISTS `blocked_users` (
  `blocker_id` INT UNSIGNED NOT NULL,
  `blocked_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`blocker_id`, `blocked_id`),
  CONSTRAINT `fk_blocked_users_blocker` FOREIGN KEY (`blocker_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_blocked_users_blocked` FOREIGN KEY (`blocked_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- === 025_two_factor.sql ===
-- 3.16 "Tweestapsverificatie" (`251:2965`) / 5.24 "Inloggen & beveiliging" (`248:2777`):
-- verplicht voor coaches, optioneel voor atleten. TOTP (authenticator-app), geen sms (vereist
-- een betaalde sms-gateway, hier niet beschikbaar). `two_factor_secret` is pending totdat de
-- eerste code bevestigd is (`two_factor_enabled` gaat dan pas op 1).
ALTER TABLE `users`
  ADD COLUMN `two_factor_enabled` TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN `two_factor_secret` VARCHAR(64) NULL,
  ADD COLUMN `password_changed_at` DATETIME NULL;

CREATE TABLE IF NOT EXISTS `known_devices` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `device_token` VARCHAR(64) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_known_devices_token` (`device_token`),
  CONSTRAINT `fk_known_devices_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- === 026_club_admin.sql ===
-- 1.12/8.27 "Wachten op goedkeuring club" / 8.28 "Clubbeheer – coaches": een club is een echte
-- entiteit (niet langer alleen de vrije tekst `coach_profiles.club_name`, die kolom blijft
-- gewoon bestaan en vrij bewerkbaar, zie CoachProfileController::update()).
--
-- Bewust GEEN backfill vanuit bestaande `club_name`-waarden: veel verschillende coaches delen
-- toevallig dezelfde clubnaam als tekst (bv. elke test-coach heet club_name "AV Sprint" — zie
-- de tientallen e2e-tests die deze letterlijke string gebruiken), dus "zelfde tekst" zou geen
-- betrouwbare basis zijn om ze allemaal aan dezelfde club-rij te knopen. Een club ontstaat pas
-- als een coach 'm expliciet aanmaakt (`POST /api/club`, wordt dan direct beheerder), en een
-- coach wordt alleen 'pending' als hij zich via een uitnodigingslink van een bestaande club
-- aanmeldt (`clubs.invite_slug`) — nooit via een toevallig gelijke vrije-tekst clubnaam. Zo
-- blijft elke bestaande registratie-/testflow die nooit zo'n link gebruikt exact hetzelfde
-- gedrag houden (altijd meteen goedgekeurd, zoals nu al het geval is).
CREATE TABLE IF NOT EXISTS `clubs` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `trust_person_email` VARCHAR(255) NULL,
  `invite_slug` VARCHAR(40) NULL,
  `invite_expires_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_clubs_invite_slug` (`invite_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE `coach_profiles`
  ADD COLUMN `club_id` INT UNSIGNED NULL AFTER `club_name`,
  ADD COLUMN `is_club_admin` TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN `approval_status` ENUM('approved', 'pending') NOT NULL DEFAULT 'approved',
  ADD CONSTRAINT `fk_coach_profiles_club` FOREIGN KEY (`club_id`) REFERENCES `clubs` (`id`) ON DELETE SET NULL;

-- === 027_chat_reports_resolve.sql ===
-- 8.28 "Clubbeheer – coaches": de clubbeheerder krijgt nu een echte, leesbare inbox voor
-- "Gesprek melden"-meldingen (migratie 024) die een van de eigen coaches van de club raken —
-- eerder kwam een melding wel écht in de database terecht, maar was nergens meer te zien.
-- `resolved_at` laat de beheerder een melding afhandelen/archiveren i.p.v. een eeuwig
-- groeiende, ongesorteerde lijst.
ALTER TABLE `chat_reports`
  ADD COLUMN `resolved_at` DATETIME NULL;
