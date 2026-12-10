-- 3.16 "Tweestapsverificatie" (`251:2965`) / 5.24 "Inloggen & beveiliging" (`248:2777`):
-- verplicht voor coaches, optioneel voor atleten. TOTP (authenticator-app), geen sms (vereist
-- een betaalde sms-gateway, hier niet beschikbaar). `two_factor_secret` is pending totdat de
-- eerste code bevestigd is (`two_factor_enabled` gaat dan pas op 1).
ALTER TABLE `users`
  ADD COLUMN `two_factor_enabled` TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN `two_factor_secret` VARCHAR(64) NULL,
  ADD COLUMN `password_changed_at` DATETIME NULL;

-- Apparaten die al eens een geldige 2FA-code hebben ingevoerd, hoeven dat niet elke login
-- opnieuw te doen (zelfde gedrag als vrijwel elke andere 2FA-implementatie).
CREATE TABLE IF NOT EXISTS `known_devices` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `device_token` VARCHAR(64) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_known_devices_token` (`device_token`),
  CONSTRAINT `fk_known_devices_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
