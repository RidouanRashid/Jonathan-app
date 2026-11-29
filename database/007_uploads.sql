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
