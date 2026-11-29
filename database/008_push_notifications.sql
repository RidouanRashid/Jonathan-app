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
