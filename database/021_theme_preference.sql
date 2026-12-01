-- 5.22 "Instellingen": Weergave heeft 3 opties (Licht/Donker/Systeem), niet 2 — de eerder
-- toegevoegde `users.dark_mode` boolean (migratie 001) kan dat onderscheid niet maken.
-- Kolom blijft onschadelijk ongebruikt staan (DROP COLUMN niet uitgevoerd op een
-- live-gemigreerde database, zie CLAUDE.md-incidentnotitie over destructieve acties).
ALTER TABLE `users`
  ADD COLUMN `theme_preference` ENUM('licht', 'donker', 'systeem') NOT NULL DEFAULT 'systeem' AFTER `dark_mode`;
