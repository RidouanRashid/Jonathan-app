-- Sectie 5: 5.14 Wedstrijd afronden, 5.15 Nieuw PR.
--
-- Geen Figma-scherm maakt ooit een `competitions`-rij aan (zie docs/screens.md) — het
-- blijkt dat 4.6/4.7/5.9 een wedstrijd gewoon als een gewone `trainings`-rij met een
-- "Wedstrijd"-tag tonen, dus een wedstrijd is functioneel een training met een vlag,
-- geen apart aan te maken entiteit. `is_competition` markeert zo'n training; de coach
-- zet die vlag bij het aanmaken (geen apart "nieuwe wedstrijd"-scherm nodig).
ALTER TABLE `trainings`
  ADD COLUMN `is_competition` TINYINT(1) NOT NULL DEFAULT 0 AFTER `is_template`;

-- Koppelt een afgeronde wedstrijd-training aan zijn `competitions`-rij (1-op-1, idempotent
-- bij opnieuw opslaan vanuit 5.14).
ALTER TABLE `competitions`
  ADD COLUMN `training_id` INT UNSIGNED NULL AFTER `athlete_id`,
  ADD UNIQUE KEY `uniq_competition_training` (`training_id`),
  ADD CONSTRAINT `fk_competitions_training` FOREIGN KEY (`training_id`) REFERENCES `trainings` (`id`) ON DELETE CASCADE;

-- Het ruwe wedstrijdresultaat, los van de PR-logica (niet elke wedstrijdpoging is een PR,
-- maar moet wel ergens als "afgerond" resultaat staan) — plus de 3 velden die Figma 5.14
-- toont en die nergens anders passen: ronde, klassering (vrije tekst, bv. "3e in serie 2",
-- nadrukkelijk geen locatieveld), en elektronische tijd (bepaalt of een handtijd als
-- officiële PR mag tellen).
CREATE TABLE IF NOT EXISTS `competition_results` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `competition_id` INT UNSIGNED NOT NULL,
  `round` ENUM('serie', 'halve_finale', 'finale') NULL,
  `placing` VARCHAR(100) NULL,
  `electronic_timing` TINYINT(1) NOT NULL DEFAULT 1,
  `result_value` VARCHAR(100) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_competition_result` (`competition_id`),
  CONSTRAINT `fk_competition_results_competition` FOREIGN KEY (`competition_id`) REFERENCES `competitions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
