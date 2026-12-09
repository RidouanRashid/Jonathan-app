-- 1.13 "Inloggen – fout" (`247:2706`) / 8.29 (web): "Na 5 pogingen wacht je 15 minuten."
-- Geen bestaand mechanisme hiervoor — brute-force-bescherming op basis van mislukte
-- inlogpogingen per account.
ALTER TABLE `users`
  ADD COLUMN `failed_login_attempts` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN `locked_until` DATETIME NULL;
