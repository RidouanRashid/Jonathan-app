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
