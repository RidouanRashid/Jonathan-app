-- 1.12/8.27 "Wachten op goedkeuring club" / 8.28 "Clubbeheer – coaches": een club is een echte
-- entiteit (niet langer alleen de vrije tekst `coach_profiles.club_name`, die kolom blijft
-- gewoon bestaan en vrij bewerkbaar, zie CoachProfileController::update()).
--
-- Bewust GEEN backfill vanuit bestaande `club_name`-waarden: veel verschillende coaches delen
-- toevallig dezelfde clubnaam als tekst (bv. elke test-coach heet club_name "AV Sprint" — zie
-- de tientallen e2e-tests die deze letterlijke string gebruiken), dus "zelfde tekst" zou geen
-- betrouwbare basis zijn om ze allemaal aan dezelfde club-rij te knopen. Een club ontstaat pas
-- als een coach 'm expliciet aanmaakt (`POST /api/club`, wordt dan direct beheerder), en een
-- coach wordt alleen 'pending' als hij zich via een uitnodigingslink van een bestaande club
-- aanmeldt (`clubs.invite_slug`) — nooit via een toevallig gelijke vrije-tekst clubnaam. Zo
-- blijft elke bestaande registratie-/testflow die nooit zo'n link gebruikt exact hetzelfde
-- gedrag houden (altijd meteen goedgekeurd, zoals nu al het geval is).
CREATE TABLE IF NOT EXISTS `clubs` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `trust_person_email` VARCHAR(255) NULL,
  `invite_slug` VARCHAR(40) NULL,
  `invite_expires_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_clubs_invite_slug` (`invite_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE `coach_profiles`
  ADD COLUMN `club_id` INT UNSIGNED NULL AFTER `club_name`,
  ADD COLUMN `is_club_admin` TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN `approval_status` ENUM('approved', 'pending') NOT NULL DEFAULT 'approved',
  ADD CONSTRAINT `fk_coach_profiles_club` FOREIGN KEY (`club_id`) REFERENCES `clubs` (`id`) ON DELETE SET NULL;
