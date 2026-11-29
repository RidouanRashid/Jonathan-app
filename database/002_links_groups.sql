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
