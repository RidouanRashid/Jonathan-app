-- 2.18/8.30 "Oefening kiezen": club-specifieke oefeningen die een coach toevoegt aan de
-- bibliotheek ("+ Nieuwe oefening voor de club"). De "Standaard" (globale) bibliotheek komt
-- bewust NIET uit deze tabel — CLAUDE.md verbiedt handmatig rijen toevoegen aan `coach-atleet`
-- buiten migraties/schema om, dus die vaste lijst staat als code-constante in
-- `api/src/Services/StandardExerciseLibrary.php`, net als andere vaste keuzelijsten elders in
-- de app (bv. `REASONS`/`STATUS_OPTIONS` in de frontend).
CREATE TABLE IF NOT EXISTS `exercise_library` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `category` ENUM('kracht', 'sprint', 'plyo', 'mobiliteit') NOT NULL,
  `added_by_coach_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_exercise_library_coach` FOREIGN KEY (`added_by_coach_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
