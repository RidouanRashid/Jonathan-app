# Figma-notities sectie 5 (5.15 – 5.23)

Bron: Figma file `ufuEqDdbolQruZKhxWAUPf`, node-ids per screen hieronder. Letterlijke Nederlandse teksten overgenomen voor gebruik in de React-opbouw.

## 5.15 Nieuw PR (node 187:1472)
Full-screen bevestiging (lijkt op een modal/overlay-stijl pagina, geen TopBar).
- Icoon: trophy in `accent-soft` cirkel (72px)
- Titel (Space Grotesk bold 22px): "Nieuw PR!"
- Subtitel: "{afstand} · {wedstrijd/locatie}" (bv. "400m · indoor Apeldoorn")
- Kaart: groot PR-cijfer (44px, accent-kleur) bv. "55,10" + subtekst "{verschil} sneller dan je vorige PR ({oude PR})" bv. "0,30 sneller dan je vorige PR (55,40)"
- Info-box (bg/line): "Je PR's zijn bijgewerkt. Percentages in je schema rekenen vanaf nu met {nieuwe PR}. {Coachnaam} ziet je nieuwe PR ook."
- Acties: "Delen" (outline) + "Klaar" (primary, accent)
- Trigger: komt na het invullen van een PR-waarde tijdens afronden (5.4/5.5) wanneer het ingevulde resultaat beter is dan het vorige PR voor die discipline.

## 5.16 Afronding wijzigen (node 187:1496)
TopBar met terug-knop, titel "Afronding wijzigen", subtitel "{trainingstitel} · {datum kort}" bv. "Tempo 300m + kracht · di 2 dec"
- Statustekst: "Kan tot 24 uur na de training · je coach ziet dat het is aangepast"
- "Wat heb je gedaan?" — radiogroep met 4 opties (zelfde opties/copy als 5.2 "Afronden – hoe ging het"):
  - Gedaan — "Alles volgens schema" (geselecteerd = huidige waarde)
  - Deels — "Niet alles, of aangepast" (→ zou naar 5.2-flow gaan voor details)
  - Gestopt — "Door pijn of een klacht" (→ 5.2-flow)
  - Niet gedaan — "Niet getraind" (→ 5.2-flow)
- "Hoe zwaar was het?" — schaal 1-10 (chips), geselecteerde waarde in accent-kleur
  - Labels onder schaal: "Heel licht" (links) / "Maximaal" (rechts)
  - Hint-tekst (accent-text): "Eerder ingevuld: {cijfer}. Tik een ander cijfer om het te wijzigen."
- Link/knop: "+ Tijden of opmerking toevoegen (optioneel)" → 5.4-achtige subflow
- Actie: "Wijziging opslaan" (primary, full-width)
- Regel: wijzigen kan tot 24u na de training; wijzigt bestaande completion/completion_results, zet een "aangepast"-indicator die de coach ziet.

## 5.17 Opgeslagen zonder internet (node 187:1566)
Full-screen bevestiging, geen TopBar.
- Icoon: wifi-doorgestreept in accent-soft cirkel
- Titel: "Opgeslagen op je telefoon"
- Subtitel: "Je hebt nu geen internet. Zodra je weer verbinding hebt, gaat je afronding automatisch naar {coachnaam}."
- Kaart met wachtrij-item: "{trainingstitel}" / "{status} · zwaarte {cijfer}" bv. "Gedaan · zwaarte 8" + Tag "Wacht op internet"
- Actie: "Terug naar Vandaag" (outline, full-width)
- Functioneel: offline-opslag van een afronding (completion) in bv. IndexedDB/localStorage; een service-worker/achtergrondsync verstuurt zodra er weer verbinding is. PWA-scope.

## 5.18 Chats (node 187:1588) — overzicht, athlete tab "Chat"
TopBar-variant zonder terugknop: subtitel "{n} coaches" bv. "2 coaches", titel "Chats" (Space Grotesk 26px)
- Lijst van gesprekken (kaart met gestapelde rijen, divider tussen rijen):
  - Avatar (initialen, cirkel) — accent-soft achtergrond voor ongelezen/laatst actief, subtle voor overig
  - Naam (bold) + Tag met disciplinenaam van de coach (bv. "Lopen", "Kracht") + rechts uitgelijnd tijdstempel ("09:16" of "gisteren" in accent-kleur als er ongelezen berichten zijn)
  - Laatste berichttekst (ellipsis bij overflow) + eventueel ongelezen-badge (rond, accent, wit cijfer)
  - Tap → 5.8 Chat met coach
- Info-kaart: "Wie ziet wat?" — "Je klachten en afrondingen zien al je coaches. Een gesprek zien alleen jij en die coach."
- TabBarAtleet onderaan met "Chat" actief (icon/message, accent-tekst)
- Functioneel: een atleet kan meerdere coaches hebben (multi-coach); elke coach-koppeling heeft een eigen 1-op-1 chat.

## 5.19 Toevoegen aan bericht (node 187:1652) — bottom sheet
Modal/overlay (achtergrond dimmed, tik = sluiten), sheet met handle.
- Titel: "Toevoegen aan je bericht"
- 3 opties (elk: icoon in accent-soft vierkant, titel bold + subtekst, chevron rechts):
  - Training — "Koppel een training aan je bericht" → 5.9 Training koppelen
  - Foto of video — "Uit je galerij, bijv. een startvideo" → galerij-picker
  - Camera — "Nu filmen of een foto maken" → camera-capture
- Actie: "Annuleren" (outline, full-width)
- Context: bijlage-kiezer vanuit de chat-composer (5.8 Chat met coach).

## 5.20 Privacy & account (node 188:1482)
TopBar met terugknop, titel "Privacy & account", subtitel "{atleetnaam}" bv. "Sanne de Vries"
- Sectie "JOUW GEGEVENS" (kaart):
  - "Mijn gegevens bekijken" / "Wat de app over je bewaart" → /privacy/mijn-gegevens
  - "Gegevens downloaden" / "Alles als bestand, binnen 24 uur per mail"
- Sectie "TOESTEMMINGEN" (kaart):
  - "Opslaan van mijn klachten" + toggle (aan) — subtekst: "Uitzetten: je coach ziet je klachten niet meer"
  - "Ouder of verzorger" (geen toggle, info-only) — "Toestemming gegeven door {ouder@voorbeeld.nl}" — alleen zichtbaar/relevant voor minderjarige atleten (koppelt aan de health-consent flow uit onboarding)
- Sectie "ACCOUNT" (kaart):
  - "Account verwijderen" (accent-rode tekst, icon/x in accent-soft vierkant) — "Al je gegevens worden binnen 30 dagen gewist" → 5.21

## 5.21 Account verwijderen (node 188:1529) — bottom sheet/modal
- Titel: "Account verwijderen?"
- Lichaamstekst: "Al je trainingen, klachten, PR's en berichten worden binnen 30 dagen gewist. Dit kun je niet ongedaan maken."
- Info-box: "Tip: download eerst je gegevens als je ze wilt bewaren."
- Acties: "Account definitief verwijderen" (primary, accent) + "Annuleren" (outline)
- Functioneel: soft-delete met 30-dagen-grace-period (zelfde patroon te overwegen als coach-kant); moet uitloggen en account markeren voor verwijdering, niet direct hard-deleten.

## 5.22 Instellingen (node 188:1546)
TopBar met terugknop, titel "Instellingen", geen subtitel.
- Sectie "MELDINGEN" (kaart, 3 toggles, alle aan):
  - "Afronden via melding" / `"Ging goed / Niet alles" na elke training`
  - "Herinnering om 21:00" / "Als je nog niet hebt afgerond"
  - "Nieuw schema" / "Zodra je coach publiceert"
- Sectie "AGENDA" (kaart, 1 toggle, aan):
  - "Trainingen in je agenda" / "Apple Agenda · wordt vanzelf bijgewerkt"
- Sectie "WEERGAVE":
  - Segmented control 3 opties: "Licht" / "Donker" / "Systeem" (Systeem = actief/geselecteerd by default)
  - Link: "Bekijk de donkere modus →" → 4.16 (Vandaag – donkere modus, preview)
- Sectie "BEVEILIGING" (kaart, 1 toggle, aan):
  - "Openen met Face ID" / "Geen wachtwoord meer nodig" (analoog aan coach QuickUnlock-feature uit sectie 1)

## 5.23 Help & contact (node 188:1607)
TopBar met terugknop, titel "Help & contact", geen subtitel.
- Sectie "VEELGESTELDE VRAGEN" (kaart, FAQ-accordion-achtige rijen, geen antwoord zichtbaar in de Figma-mock — waarschijnlijk uitklapbaar):
  - "Hoe rond ik een training snel af?"
  - "Mijn coach staat er niet in"
  - "Hoe werken percentages en PR's?"
  - "Wie ziet mijn klachten?"
- Sectie "CONTACT" (kaart):
  - "Mail ons" / "Antwoord binnen 1 werkdag" (icon/mail)
  - "Probleem melden" / "Met een schermafbeelding erbij" (icon/help)
- Footer: "Coach Atleet · versie 1.0"

## Gedeelde observaties
- TopBar-variant zonder terugknop (gebruikt op 5.18 Chats) toont subtitel BOVEN de titel (klein, grijs) i.p.v. eronder — vergelijkbaar patroon als Overview (coach) waarschijnlijk.
- Bottom-sheet modals (5.19, 5.21) delen hetzelfde patroon: dimmed achtergrond (tap = sluiten/BACK), sheet met drag-handle, rounded-tl/tr 24px.
- "Schakelaar" (toggle) is een los SVG-asset in de Figma-export; in de React-opbouw hergebruiken we de bestaande Switch/Toggle-component uit de coach-kant indien aanwezig, anders een nieuwe simpele Switch-component bouwen.
