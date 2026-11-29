-- 3.1 "Afrondingen": filter "Ongelezen" = coach heeft deze afronding nog niet bekeken/afgehandeld.
ALTER TABLE `completions`
  ADD COLUMN `acknowledged_at` DATETIME NULL AFTER `submitted_at`;

-- 3.3 "Klachtmelding": coach kan reageren; status van opvolging.
ALTER TABLE `complaints`
  ADD COLUMN `acknowledged_at` DATETIME NULL AFTER `created_at`;
