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
