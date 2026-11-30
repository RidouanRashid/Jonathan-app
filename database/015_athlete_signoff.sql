-- Sectie 4 (atleet — vóór de training): 4.9 Afmelden, 4.10 Klacht vooraf, 4.12 PR invullen.

-- 4.9 "Kun je niet (volledig) trainen?" — reden bij een afmelding (status='afgemeld' bestond al).
ALTER TABLE `completions`
  ADD COLUMN `signoff_reason` ENUM('ziek', 'kan_niet', 'later') NULL AFTER `status`,
  ADD COLUMN `late_minutes` SMALLINT UNSIGNED NULL AFTER `signoff_reason`;

-- 4.10 "Wat kun je wel?" — alleen ingevuld bij een klacht vooraf (context='vooraf').
ALTER TABLE `complaints`
  ADD COLUMN `capability` ENUM('alleen_kracht', 'alleen_loopwerk', 'niets') NULL AFTER `onset`;

-- 4.12 "Getest" vs "Geschat" (chip) — zegt hoe zeker de atleet van zijn PR-waarde is.
ALTER TABLE `prs`
  ADD COLUMN `is_estimated` TINYINT(1) NOT NULL DEFAULT 0 AFTER `value`;
