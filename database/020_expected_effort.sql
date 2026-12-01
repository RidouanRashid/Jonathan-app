-- 5.1 "Afronden - snel": "Voorgesteld: {cijfer}, zoals je coach verwachtte." — de coach kan
-- een verwachte zwaarte (RPE) per training instellen, getoond als voorgestelde
-- default-waarde bij het afronden.
ALTER TABLE `trainings`
  ADD COLUMN `expected_effort` TINYINT UNSIGNED NULL AFTER `note_for_athletes`;
