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
