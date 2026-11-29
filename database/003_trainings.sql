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
