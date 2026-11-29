-- 3.10 "Groep beheren": standaardinstellingen per groep (herinnering afronden, melding bij klacht).
ALTER TABLE `groups`
  ADD COLUMN `reminder_enabled` TINYINT(1) NOT NULL DEFAULT 1 AFTER `discipline`,
  ADD COLUMN `complaint_notify_enabled` TINYINT(1) NOT NULL DEFAULT 1 AFTER `reminder_enabled`;
