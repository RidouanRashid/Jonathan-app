-- 5.3 "Afronden - klachten": de "Soort"-chips in Figma zijn Plotseling / Stijfheid / Kramp /
-- Zeurend / Oude blessure / Weet ik niet (niet de eerder aangenomen Plotseling/Geleidelijk uit
-- de fase-0 inschatting). Kolom hernoemd van onset naar kind en optioneel gemaakt ("mag je
-- overslaan"). Coach-kant (3.3 Klachtmelding) toont dit label voortaan letterlijk.
ALTER TABLE `complaints`
  CHANGE COLUMN `onset` `kind` ENUM('plotseling', 'stijfheid', 'kramp', 'zeurend', 'oude_blessure', 'weet_niet') NULL;

-- 5.4/5.16: resultaat per schema-regel wordt opgeslagen/overschreven (afronden + latere wijziging),
-- dus een unieke sleutel i.p.v. losse inserts die zouden dupliceren.
ALTER TABLE `completion_results`
  ADD UNIQUE KEY `uniq_completion_row` (`completion_id`, `schema_row_id`);
