# Figma-notities sectie 5 (5.8 – 5.14)

Bron: Figma file `ufuEqDdbolQruZKhxWAUPf`, node-ids per screen hieronder. Letterlijke Nederlandse teksten overgenomen voor gebruik in de React-opbouw. Zelfde opzet als `figma-sectie5-notes-5.15-5.23.md`.

## 5.8 Chat met coach (node 147:1077)

1:1-chatthread, atleet-kant. TopBar met terugknop: titel "Mark Koster" (coachnaam), subtitel "Coach · reageert meestal binnen een paar uur" (rol + reactietijd-indicatie, geen online/offline-status).

- Datumscheider (pill, bg-subtle): "Vandaag"
- Bericht/ik (bubble rechts, bg-ink/wit tekst) bevat zowel een **gekoppeld-trainingkaartje** als tekst in één bubble:
  - Trainingkaartje "Training ⟶ 4.8" (tappable, navigeert naar "Training terugkijken"): icoon/run in accent-vierkant (26px) + titel bold "Tempo 4×300m" + meta "wo 26 nov · deels · zwaarte 8" + chevron. Kaartje heeft eigen donkerdere achtergrond (`ink-2`) bovenop de bubble-achtergrond (`ink`).
  - Berichttekst: "Waarom haalde ik rep 4 niet meer in tempo?"
  - Tijd: "08:41"
- Bericht/ander (bubble links, bg-card wit, border-line): "Je herstel na het weekend was te kort. Ik zet de rust vandaag op 5 minuten." — "09:15"
- **Systeemregel** (losse rij, géén bubble — volle breedte, bg-subtle, gecentreerde kleine tekst): "Mark paste Tempo 300m + kracht van vandaag aan: rust 4′ → 5′" — audit-regel bij een schema-wijziging vanuit de chat, zelfde concept als genoemd in coach-kant `ChatBubble.tsx`'s "system"-variant (nog niet gebouwd).
- Bericht/ander: "Vanavond gewoon trainen, rustig aan met je kuit" — "09:16"
- Invoerbalk (bg-card, border-top):
  - **Snelle antwoorden** (horizontaal scrollbare chips, bg-subtle pill): "👍", "Komt goed", "Ik kom later", "Bedankt!" — **andere copy dan coach-kant** (`ChatThread.tsx` coach gebruikt `['👍 Goed gedaan', 'Rust goed uit', 'Bel me even']`); atleet-kant heeft een eigen quick-reply-set.
  - **Gekoppelde training** (voorvertoning vóór versturen, alleen zichtbaar als er iets via 5.19→5.9 is gekozen): accent-soft balk met icoon/run, tekst "Over: Snelheid 6×60m · vr 28 nov", en een icoon/x rechts om de koppeling weer te verwijderen vóór verzenden.
  - Knoppenrij: "Toevoegen ⟶ 5.19" (ronde + -knop, bg-subtle, 38px) · tekstveld placeholder "Typ je vraag…" · "Inspreken" (ronde mic-knop, bg-subtle, 38px — **voice memo**, nieuw, geen bestaand concept in coach-kant) · "Versturen" (ronde send-knop, bg-accent, 38px).
- TabBarAtleet onderaan met "Chat" actief (icon/message, accent-tekst, bold).

**Vergelijking met coach-kant (`frontend/src/components/ChatBubble.tsx` + `frontend/src/routes/coach/ChatThread.tsx`):**
- De basis-bubbelstijl is **identiek en direct herbruikbaar**: `variant="mine"` (bg-ink, wit) komt exact overeen met "Bericht/ik", `variant="other"` (card/wit, border-line, ink-tekst) komt exact overeen met "Bericht/ander". Geen nieuwe bubble-component nodig voor tekst-only berichten.
- Het **trainingkaartje binnen een bubble** is in Figma veel rijker dan de huidige implementatie: `ChatThread.tsx` rendert een trainingsbijlage nu als `<div className="mb-1 rounded bg-black/5 px-2 py-1 text-xs font-semibold">🏃 {m.trainingTitle}</div>` — een niet-klikbare grijze pil met alleen de titel. Figma 5.8 toont een **tappable kaartje** (eigen donkere achtergrond, icoon in accentvierkant, titel + metaregel met datum/status/zwaarte, chevron, navigeert naar 4.8). Dit geldt voor beide kanten (coach 3.6 gebruikt vermoedelijk dezelfde component) — het huidige kaartje moet worden uitgebreid, niet alleen voor de atleet-kant.
- De **"system"-variant** die in `ChatBubble.tsx`'s commentaar al als "gezien in Figma maar niet gebouwd" stond, is hier bevestigd nodig: een losse, volle-breedte, gecentreerde systeemregel — geen link/rechts bubble, dus geen uitbreiding van de bestaande `variant` prop maar een apart renderpad (bv. een `SystemLine`-component naast `ChatBubble`).
- **Voice memo's (mic-knop)** en de **"gekoppelde training vóór versturen"-preview met x-knop** bestaan nog helemaal niet in `ChatThread.tsx` (coach-kant heeft geen "+"-bijlageknop, geen mic, geen preview-strip) — dit zijn nieuwe features voor zowel atleet- als mogelijk coach-composer.
- Topbar-subtitel "Coach · reageert meestal binnen een paar uur" is een nieuw patroon: huidige `ChatThread.tsx` toont alleen `otherUserName` zonder rol/statusregel.
- **Leesbevestigingen ("gezien"-indicator):** niet zichtbaar in deze Figma-frame — geen check-marks of "gezien om …"-tekst in de bubbles. De database heeft wel een `message_reads`-tabel (zie `006_chat.sql`), maar dat wordt kennelijk (nog) niet in de UI getoond op dit scherm.

## 5.9 Training koppelen (node 147:1169)

Bottom sheet (modal, dimmed achtergrond "Achtergrond ⟶ BACK" = tap sluit de sheet), sheet met drag-handle, rounded-tl/tr 24px.

- Titel (Space Grotesk bold 18px): "Over welke training?"
- Subtitel: "De training komt als kaartje boven je bericht. Je coach ziet meteen waar het over gaat."
- **Lijst van trainingen/wedstrijden** (kaart, card wit, rijen met divider, elke rij "⟶ 5.8" — tap koppelt en gaat terug naar de chat):
  - "Tempo 300m + kracht" / "Vandaag" — Tag "Gepland" (neutral/grijs)
  - "Wedstrijd 400m" / "za 29 nov" — Tag "Niet ingevuld" (neutral/grijs)
  - "Snelheid 6×60m" / "vr 28 nov" — Tag "Gedaan" (success/groen)
  - "Tempo 4×300m" / "wo 26 nov" — Tag "Deels" (accent/oranje-rood)
  - "Kracht + core" / "ma 24 nov" — Tag "Gedaan" (success/groen)
  - "Duur 30 min" / "di 18 nov" — Tag "Afgemeld" (neutral/grijs)
- Toelichting (klein, muted): "Geen filters: de laatste trainingen staan bovenaan, scroll voor oudere." — **expliciet bevestigd: geen zoek/filterveld**, puur chronologisch (nieuwste boven), scrollbaar.
- Actie: "Annuleren" (outline, full-width)

**Functioneel:** de lijst combineert **zowel trainingen als wedstrijden** in één feed (zie "Wedstrijd 400m" tussen de gewone trainingen) — dit is dus niet alleen een `GET /api/trainings`-achtige call maar een samengestelde athlete-activiteitenfeed (trainingen + competities), gesorteerd op datum aflopend. De status-tags herhalen exact het vocabulaire uit 5.2/3.1/5.16 (Gedaan/Deels/Gestopt/Niet gedaan) plus "Gepland"/"Niet ingevuld"/"Afgemeld" voor nog-niet-afgeronde of afgemelde items. Dit is het scherm bedoeld in 5.19 "Toevoegen aan bericht" → "Training — Koppel een training aan je bericht".

## 5.10 Progressie (node 14:980)

TopBar-variant zonder terugknop (tab-root): subtitel "Sanne de Vries · 200m · 400m" (atleetnaam + haar disciplines/afstanden), titel "Progressie" (Space Grotesk 26px).

- Segmented control (2 opties): "Lopen" (actief/wit) / "Kracht ⟶ 5.11"
- Sectiekop (uppercase, muted): "Persoonlijke records"
- 3 PR-tegels naast elkaar (card wit, elk 1/3 breed): "200m" → "24,85" · "300m" → "39,90" · "400m" → "55,40" (cijfers Space Grotesk bold 18px, geen eenheid/"s" getoond in de tegel zelf)
- Link: "PR's toevoegen of bewerken ⟶ 5.12"
- **Grafiek-kaart "Kilometers per week"** (bar chart, 6 weken): titel "Kilometers per week", subtitel rechts "km · voor 800m+" (metric is dus specifiek voor duur-/middenafstandslopers, niet universeel voor elke discipline — sprintersmetriek is in deze frame niet te zien). Staven w44–w49 met waardes 18/22/25/21/27/24; laatste staaf (huidige week, w49) in accent-kleur, overige in chip-grijs. Geen as-labels/legenda buiten de cijfers boven elke staaf.
- Link-kaart: "Al je eerdere trainingen ⟶ 4.7" (card met border, accent-text kleur, chevron rechts)
- TabBarAtleet met "Progressie" actief

**Functioneel:** de grafiek toont expliciet "voor 800m+" — de metriek (km/week) is dus conditioneel op de discipline/afstand van de atleet; voor andere disciplines (bv. sprint, kracht) zal een andere metriek/grafiek nodig zijn die hier niet gevangen is (5.11 toont voor kracht geen trend-grafiek, zie onder). Dit is een aanname/open vraag voor de implementatie: welke metriek per disciplinegroep.

## 5.11 Progressie – kracht (node 135:900)

Zelfde TopBar-variant, subtitel "Sanne de Vries · kracht".

- Segmented control: "Lopen ⟶ 5.10" / "Kracht" (actief)
- Sectiekop: "1RM (max. 1 herhaling) · records"
- Kaart met 3 oefeningen (geen grafiek/trend hier — anders dan 5.10):
  - "Back squat" — "100 kg" / meta "Getest · okt 2026"
  - "Hang clean" — "70 kg" / meta "Geschat uit 3RM"
  - "Hip thrust" — "140 kg" / meta "Getest · okt 2026"
  - (meta-tekst is platte tekst, geen Tag-component — twee methodes: "Getest" = direct 1RM-test, "Geschat uit Xrm" = berekend uit een lagere-herhalingstest)
- Link: "1RM toevoegen of bewerken ⟶ 5.12"
- **"Rekenhulp"-kaart** (percentage-calculator, vervangt hier de grafiek):
  - Icoon/calc in subtle-vierkant + titel "Rekenhulp" + subtekst "Van je 1RM naar een percentage"
  - Oefening-kiezer (dropdown-achtige rij, chevron): "Back squat · 1RM 100 kg"
  - Percentage-chips (8 stuks, 2 rijen wrap): 50% → 50 kg, 60% → 60 kg, 70% → 70 kg, 75% → 75 kg, 80% → 80 kg, **85% → 85 kg (donkere/geselecteerde chip, bg-ink)**, 90% → 90 kg, 95% → 95 kg
  - Footnote: "Afgerond op 2,5 kg. Staat er een % in je schema, dan rekent de app dit al voor je uit."
- TabBarAtleet met "Progressie" actief

**Functioneel:** dit scherm bevestigt hoe %-gebaseerde trainingsvoorschriften (bv. "80%" in een schema-regel) automatisch naar kg worden omgerekend op basis van de laatst bekende 1RM-PR van de atleet, afgerond op 2,5 kg. Er is **geen historische trendgrafiek** voor kracht in deze frame — de "kracht"-progressie-view toont alleen de huidige PR's + de rekenhulp, geen tijdlijn/staafdiagram zoals bij lopen.

## 5.12 Mijn PR's (node 88:943)

TopBar met terugknop: titel "Mijn PR's", subtitel "Via Progressie · gebruikt voor het omrekenen".

- Sectiekop: "Lopen"
- Kaart met PR's per afstand (geen aparte Tag voor bron, platte metatekst):
  - "200m" — "24,85 s" / "Wedstrijd · jun 2026"
  - "300m" — "39,90 s" / "Training · nov 2026"
  - "400m" — "55,40 s" / "Wedstrijd · jul 2026"
  - (datumgranulariteit is **maand + jaar**, geen exacte dag; **geen locatieveld per PR-rij** zichtbaar — bron is alleen "Wedstrijd" of "Training", geen plaatsnaam)
- Sectiekop: "Kracht · 1RM = max. 1 herhaling"
- Kaart met kracht-PR's:
  - "Back squat" — "100 kg" / "Getest · okt 2026"
  - "Hang clean" — "70 kg" / "Geschat uit 3RM"
  - "Hip thrust" — "140 kg" / "Getest · okt 2026"
- **"Zo rekent de app"-kaart** (donkere info-kaart, uppercase label): rekenvoorbeelden "400m op 80% → 55,40 ÷ 0,80 = 69,3 s" en "Back squat 50% van 100 kg = 50 kg", footnote "Kracht wordt afgerond op 2,5 kg"
- **"Auto PR"-instelling** (kaart met toggle): "Nieuwe PR automatisch voorstellen" / "Als je in een training sneller of zwaarder gaat" + Schakelaar — bepaalt of de app automatisch een nieuw-PR-voorstel toont (koppelt aan het 5.15 "Nieuw PR"-triggermechanisme).
- Actie onderaan: "+ PR toevoegen" (primary, accent, full-width) — geen gekoppeld node in deze batch; vermoedelijk hergebruikt 4.12 "PR invullen" (`159:1558`, al in sectie 4 gedocumenteerd) of een vergelijkbare invulflow.

**Geen edit-iconen/chevrons per PR-rij en geen trend-indicator (↑/↓/delta) in de lijst** — dat soort vergelijking ("0,30 sneller dan je vorige PR") komt alleen voor op het 5.15 "Nieuw PR"-moment zelf, niet in dit overzicht.

## 5.13 Profiel (node 14:1072)

TopBar-variant zonder terugknop (tab-root): subtitel "Account", titel "Profiel".

- **Persoon-kaart**: avatar (initialen "SV", accent-soft achtergrondcirkel 56px) + naam "Sanne de Vries" (bold 17px) + subtekst "200m · 400m · [CLUBNAAM]" (disciplines + club — **"[CLUBNAAM]" staat letterlijk als haakjes-placeholder in de Figma-mock**, dus clubnaam-content is in het ontwerp zelf nog niet ingevuld) + icoon/edit rechts (opent vermoedelijk een edit-profielform, geen apart node in deze batch).
- Sectiekop: "Mijn coaches"
- Kaart met coach-rijen (geen "⟶"-navigatiepijl in de laagnaam voor individuele rijen — bestemming niet expliciet gespecificeerd in Figma):
  - "Mark Koster" (avatar MK, zwart) — "Lopen + kracht · gekoppeld sinds sep 2026" + chevron
  - "Esther Visser" (avatar EV, zwart) — "Kracht · gekoppeld sinds okt 2026" + chevron
- "+ Coach toevoegen ⟶ 4.1" (dashed border, bevestigt multi-coach: atleet kan via dezelfde "Coach zoeken"-flow een 2e/3e coach koppelen)
- Sectiekop: "Meer"
- Kaart met links:
  - "Instellingen ⟶ 5.22" / "Meldingen, agenda, weergave, Face ID"
  - "Privacy & account ⟶ 5.20"
  - "Help & contact ⟶ 5.23"
  - "Wissel naar coach ⟶ 2.1" / "Als je ook coach bent" (dubbele-rol-wissel, analoog aan coach-kant `POST /api/profile/switch-role`)
  - "Uitloggen ⟶ 1.1" (geen chevron, geen subtekst; divider-kleur in de broncode valt terug op letterlijk "black" i.p.v. het normale divider-token — waarschijnlijk een Figma-exportquirk, geen bewuste destructieve roodkleuring)
- TabBarAtleet met "Profiel" actief

## 5.14 Wedstrijd afronden (node 187:1428)

TopBar met terugknop: titel "Wedstrijd 400m" (naam/discipline van de al bestaande wedstrijd-entiteit), subtitel "Za 29 nov · Indoor Apeldoorn" (datum + locatie — komt overeen met `competitions.competition_date`/`competitions.location`, dus de wedstrijd is al eerder aangemaakt; dit scherm vult alleen het resultaat in).

- Sectiekop: "Je tijd"
- **Tijd-kaart** (groot, gecentreerd): "55,10" + eenheid "s" (Space Grotesk bold 48px) + hint "Tik om te wijzigen" (tap opent vermoedelijk een cijfer-invoer/keypad, geen zichtbaar inputveld in de rust-staat)
- Info-box (accent-soft): "Sneller dan je PR (55,40). Na opslaan wordt dit je nieuwe PR." — live vergelijking met de bestaande PR voor deze discipline; bevestigt de trigger naar 5.15 "Nieuw PR" na opslaan.
- Sectiekop: "Ronde"
- Segmented control (3 opties): "Serie" (actief) / "Halve finale" / "Finale" — **nieuw concept, geen kolom in `competitions`/`prs`**.
- Invoerveld "Plaats (optioneel)" met voorbeeldwaarde "3e in serie 2" — **let op naamgevingsverwarring**: dit is een vrije-tekst **klassering/positie binnen de ronde** ("3e in serie 2"), niet de wedstrijdlocatie (die staat al in de TopBar-subtitel/`competitions.location`). Geen apart schemaveld hiervoor.
- "Opties"-kaart: "Elektronische tijd" (toggle) / "Handtijd telt niet als officieel PR" — **nieuw boolean-veld, geen kolom in `prs`**; bepaalt of het resultaat als officiële PR mag tellen.
- Actie: "Opslaan" (primary, accent, full-width)

**Database-fit-check tegen `database/005_prs_competitions.sql`:**
- `competitions` heeft al `name`, `competition_date`, `location` — past bij de TopBar-data (naam/datum/locatie van de wedstrijd zelf).
- `prs` heeft `exercise_name`, `value` (VARCHAR, dus "55,10" past net als elders "100 kg"/"24,85 s"), `achieved_at`, `competition_id` — dit volstaat voor het PR-record zelf (en matcht de PR-detectielogica "sneller dan je PR" → nieuwe rij / update).
- **Ontbreekt volledig in het huidige schema:** een plek om het **wedstrijdresultaat zelf** op te slaan los van de PR-logica (niet elke wedstrijdpoging is een PR, maar moet wel ergens als "afgerond" resultaat staan — vergelijkbaar met `completion_results` voor gewone trainingen), plus de 3 nieuwe velden `ronde` (enum serie/halve finale/finale), `plaats`/klassering (vrije tekst, optioneel) en `elektronische_tijd` (boolean). Dit wijst op een nieuwe tabel (bv. `competition_results`) of uitbreiding van `competitions`/`prs` met deze kolommen, plus een link naar de athlete-completion-achtige flow (vergelijkbaar met hoe 5.4/5.5 bij trainingen werkt) zodat een wedstrijd ook zonder nieuwe PR als "afgerond" wordt gemarkeerd.

## Gedeelde observaties

- **ChatBubble-hergebruik:** de bestaande coach-kant `ChatBubble.tsx` (`frontend/src/components/ChatBubble.tsx`) is 1-op-1 herbruikbaar voor de tekstuele basis van atleet-bubbels (`mine`/`other` matchen exact). Twee uitbreidingen zijn nodig voor zowel coach- als atleetkant, niet alleen voor 5.8:
  1. Een rijker, tappable **trainingkaartje binnen een bubble** (icoon + titel + meta + chevron, navigeert naar het trainingsdetailscherm) in plaats van de huidige simpele `bg-black/5`-pil in `ChatThread.tsx`.
  2. Een losse **"systeemregel"**-weergave (volle breedte, gecentreerd, geen links/rechts-bubble) voor audit-berichten bij schema-wijzigingen vanuit de chat — bevestigt de "system"-variant die in `ChatBubble.tsx`'s eigen commentaar al als ontbrekend was gemarkeerd.
  - Nieuw t.o.v. beide bestaande chatten: een bijlage-voorvertoning vóór verzenden (gekoppelde training met x-knop om te verwijderen), een "+"-knop naar de bijlage-kiezer (5.19 → 5.9/galerij/camera), en een "Inspreken" (voice memo) knop. Geen van deze bestaat nu in `ChatThread.tsx` (coach-kant), dus dit is nieuwe functionaliteit voor de chatcomposer in het algemeen, niet alleen atleet-specifiek.
  - Snelle-antwoorden-chips verschillen bewust per rol: coach = `['👍 Goed gedaan', 'Rust goed uit', 'Bel me even']`, atleet = `['👍', 'Komt goed', 'Ik kom later', 'Bedankt!']`.
  - Leesbevestigingen ("gezien") zijn in geen van beide Figma-chatframes visueel aanwezig, ondanks dat `message_reads` al in het schema bestaat (`006_chat.sql`) — blijkbaar (nog) niet gebruikt in de UI.

- **API/schema-implicaties voorbij de bestaande `prs`/`competitions`-tabellen:**
  - **Progressie (5.10/5.11):** vereist een nieuw endpoint (`GET /api/athlete/progress` is al gepland in `screens.md`) dat zowel een lopen-metriek (bv. km/week, mogelijk afstand-afhankelijk — "voor 800m+" expliciet genoemd) als een kracht-1RM-overzicht + percentage-rekenhulp teruggeeft. Er is geen trend-/historiekkolom nodig voor kracht (geen grafiek getoond), maar wel voor lopen (weekvolume per week, 6 datapunten). De koppeling "welke metriek voor welke discipline" is in de Figma-data niet volledig gespecificeerd — alleen "voor 800m+" als hint.
  - **Mijn PR's (5.12):** de groepering "Lopen" vs "Kracht" gebeurt in Figma kennelijk op basis van welke oefeningen het zijn, niet op een expliciet schemaveld — `prs.exercise_name` is vrije tekst zonder categorie-kolom. Voor een robuuste implementatie (i.p.v. op naam gokken) is een `category`/`discipline_type`-kolom (bv. ENUM 'lopen'/'kracht') op `prs` aan te raden. Ook ontbreekt een kolom voor de **methode** bij kracht-PR's ("Getest" vs "Geschat uit 3RM") — nu alleen vrije tekst in de mock. En de "Auto PR"-toggle ("Nieuwe PR automatisch voorstellen") impliceert een nieuwe instelling (gebruikersniveau), niet aanwezig in `001_users.sql` (niet gelezen in dit onderzoek, maar niet vermeld in `005_prs_competitions.sql`).
  - **Wedstrijd afronden (5.14):** grootste schema-gat van de onderzochte schermen. `competitions`/`prs` dekken naam/datum/locatie/PR-waarde, maar missen volledig: een plek voor het **ruwe wedstrijdresultaat als "afgerond"-record** (los van of het een PR is), plus drie nieuwe velden: `ronde` (serie/halve finale/finale), vrije-tekst **klassering** (bv. "3e in serie 2" — nadrukkelijk geen locatieveld, ondanks de naam "Plaats" in de UI-copy), en een `elektronische_tijd`-boolean (handtijd telt niet als officiële PR). Aanbevolen: een nieuwe `competition_results`-tabel (analoog aan `completion_results` voor training-afrondingen) met FK naar `competitions`, of uitbreiding van `prs` met deze kolommen plus een `is_official`/`electronic_timing`-vlag die de "sneller dan je PR"-logica mede bepaalt (een snellere handtijd zou dan bv. geen PR mogen triggeren).
  - **Training koppelen (5.9):** het gecombineerde trainingen+wedstrijden-feed zonder zoek/filter impliceert een enkel endpoint dat beide entiteiten samenvoegt en sorteert op datum — niet simpelweg `GET /api/trainings`.
