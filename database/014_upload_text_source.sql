-- 2.10 "Uploaden – bron kiezen" laat ook "Tekst plakken" zien (bv. uit WhatsApp), naast
-- Excel/CSV/PDF/foto — een vierde bron die niet in de oorspronkelijke opdracht stond maar
-- wel expliciet in Figma 0.1/2.10. Zie CLAUDE.md voor de scope-beslissing (gebruiker koos
-- voor volledige ondersteuning van alle bronnen, met lokale OCR).
ALTER TABLE `uploads`
  MODIFY COLUMN `source_type` ENUM('excel', 'csv', 'pdf', 'foto', 'tekst') NOT NULL;
