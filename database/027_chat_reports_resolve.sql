-- 8.28 "Clubbeheer – coaches": de clubbeheerder krijgt nu een echte, leesbare inbox voor
-- "Gesprek melden"-meldingen (migratie 024) die een van de eigen coaches van de club raken —
-- eerder kwam een melding wel écht in de database terecht, maar was nergens meer te zien.
-- `resolved_at` laat de beheerder een melding afhandelen/archiveren i.p.v. een eeuwig
-- groeiende, ongesorteerde lijst.
ALTER TABLE `chat_reports`
  ADD COLUMN `resolved_at` DATETIME NULL;
