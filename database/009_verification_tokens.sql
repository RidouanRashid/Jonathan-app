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
