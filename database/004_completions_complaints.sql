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
