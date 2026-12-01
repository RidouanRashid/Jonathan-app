# Coach Atleet — projectregels

Dit project bouwt de **Coach Atleet** app na vanuit Figma: een atletiek-app voor coaches en atleten.
Bron: Figma-bestand, fileKey `ufuEqDdbolQruZKhxWAUPf`, alles op pagina/node `7:35`.
Werk **scherm voor scherm**, in fases, en stop na elke fase (en in fase 1 na elke sectie) voor review.
Vraag het bij twijfel of tegenstrijdigheid in Figma. Verzin geen extra functies.

## Omgeving (XAMPP, Windows)

- Apache + PHP 8.2.12 + MariaDB draaien via XAMPP, als processen (niet als Windows-services).
- Projectmap staat al op `C:\xampp\htdocs\Jonathan-app` → bereikbaar via `http://localhost/Jonathan-app/api/...`.
- **PHP en Composer staan niet in de systeem-PATH.** Gebruik volledige paden:
  - PHP: `C:\xampp\php\php.exe`
  - Composer (phar): `C:\xampp\php\php.exe C:\xampp\php\composer.phar`
  - Node v24.12.0 en npm 11.11.1 staan wel in de PATH.
- MySQL: gebruiker `root`, geen wachtwoord, client op `C:\xampp\mysql\bin\mysql.exe`.
- Databasenaam bevat een streepje: gebruik in SQL altijd backticks: `` `coach-atleet` ``.
- Verbindingsgegevens staan in `.env` (in `.gitignore`); `.env.example` bevat geen geheimen.
- Wijzig nooit zelf de Apache-configuratie zonder het eerst te vragen.

## Databases — strikte scheiding

- **`coach-atleet`** (bestaat al, leeg): de echte database. **Hier komt nooit dummy- of testdata in**, en er komt ook nooit hardcoded demo-data in de frontend-code. Alleen schema (migraties), nooit handmatig rijen toevoegen. Verwijder hier nooit tabellen of rijen zonder het te vragen.
- **`coach-atleet-test`**: apart aangemaakt door `database/migrate.php` / `database/seed-test.php` en door de tests. Bevat de testverhaallijn (Mark Koster, Sanne de Vries, enz. — zie Figma sectie 0 en de opdracht). Alleen hier mag testdata staan.
- Schemawijzigingen gaan altijd via een nieuwe genummerde migratie (`database/00X_....sql`), nooit door het schema direct te wijzigen.

## Structuur

- `/api` — PHP 8 REST API, geen zwaar framework. PDO + prepared statements, Composer voor libraries, kleine eigen router. JSON in/uit. Wachtwoorden via `password_hash`. Sessies of tokens + CSRF-bescherming.
- `/database` — `schema.sql`, genummerde migraties, `migrate.php` (voert uit op `coach-atleet` of de testdatabase), `seed-test.php` (alleen testdatabase).
- `/frontend` — React + TypeScript + Vite + React Router + Tailwind CSS. PWA (`vite-plugin-pwa`), installeerbaar, offline-afronden. Dev server proxyt `/api` naar Apache.
- `/docs/screens.md` — tabel van elk Figma-scherm: node-ID, route, API-endpoints, mobiele/laptop-layout, status (todo/klaar).
- Excel/CSV inlezen met **SheetJS** in de frontend; alleen gecontroleerde regels gaan naar de API.
- Chat: polling (~5s) terwijl het gesprek open is. Geen websockets.
- Uploads/bijlagen naar `/api/storage`, buiten de webroot / afgeschermd. DB bevat alleen het pad.
- Pushmeldingen (fase 2): Web Push via `minishlink/web-push`; geplande taken via een PHP-script dat Windows Taakplanner periodiek start.
- Inloggen met Apple/Google: optioneel, later. Eerst e-mail + wachtwoord.

## Eén codebase, één responsive app

Mobiel en web zijn **dezelfde app** (geen twee aparte implementaties):
- Mobiel (< 1024px): tab-balk onderaan.
- Laptop (≥ 1024px): donkere zijbalk links, panelen naast elkaar, kleine stappen als dialog.
Elke functie = **één route**, met een responsive layout voor beide breedtes.

## Conventies

- Code, bestandsnamen, variabelen: Engels.
- **Alle UI-teksten: Nederlands**, letterlijk zoals in Figma.
- Lettertypes: **Inter** (tekst), **Space Grotesk** (koppen), via Google Fonts.
- Tikdoelen ≥ 44px, tekst ≥ 11px. Afronding/spacing zoals in Figma.
- `apiFetch` (frontend) stuurt altijd `cache: 'no-store'` mee. Zonder dat kan de browser
  een GET-respons uit de HTTP-cache serveren nadat de data server-side al is gewijzigd —
  gevonden via een Playwright-test die na een PUT soms (niet altijd) nog de oude waarde
  liet zien op het eerstvolgende scherm. Nooit per-aanroep overschrijven.

## Design tokens (Figma-collectie "Coach Atleet")

Opgehaald met `get_variable_defs` (section 0, Componenten, sectie 1, sectie 8 — geen dark-mode in de variabele-collectie zelf):

| token | hex | token | hex |
|---|---|---|---|
| bg | #f4f3ef | subtle | #edece8 |
| ink | #15171a | border | #d5d3cc |
| ink-2 | #22252a | white | #ffffff |
| card | #ffffff | overlay | #3a3c40 |
| accent | #c8441f | warn-soft | #fff1cc |
| accent-soft | #fce9e2 | warn-line | #e0b44c |
| accent-text | #7a2710 | note | #fff6d6 |
| accent-light | #f0a68c | muted | #5f6368 |
| success | #2f6b3f | muted-2 | #4a4e54 |
| success-soft | #e1efe4 | on-dark-muted | #b9bcc2 |
| success-text | #22502f | line | #e2e0d9 |
| | | divider | #efede7 |
| | | chip | #e8e6e0 |

Let op twee afwijkingen t.o.v. de oorspronkelijke tokenlijst:
- **`accent-dark`** komt in geen enkel onderzocht scherm (sectie 0, Componenten, sectie 1, hele sectie 8) als geverfde waarde voor — vermoedelijk ongebruikt in dit bestand. Tot een scherm het wél gebruikt: behandel als een programmatisch afgeleide donkerdere tint van `accent` (voor hover/pressed-states), niet als los Figma-token.
- **`ink-3: #33373d`** is een extra token dat wél voorkomt (sectie 1) maar niet in de oorspronkelijke lijst stond — toegevoegd.
- Scherm **4.16 "Vandaag – donkere modus"** heeft geen eigen mode in de variabele-collectie; dat scherm wordt los geïnspecteerd zodra het gebouwd wordt (fase 2).

## Componenten (zie Figma-sectie "Componenten", node `7:52`)

**Bevestigd als losse Figma-componenten** (exacte varianten/opmaak, haal op met `get_design_context`):
- `Button` (`3:39`): Primary (bg accent, witte bold 15px tekst) / Dark (bg ink) / Outline (1px border) — h-50, rounded-14, px-16.
- `Chip` (`3:32`): Selected (bg ink, wit) / Default (bg chip, ink-tekst) — rounded-full, px-12 py-7.
- `Tag` (`3:46`): Accent / Success / Neutral — rounded-6, px-8 py-3, bold 11px.
- `TopBar` (`7:230`): variant Terug=Ja (backknop 44px + titel/subtitel op één regel) / Terug=Nee (subtitel boven, titel 26px bold eronder).
- `InputField` (`7:246`): **3 states, niet 2** — Standaard, Focus, én **Controleren** (warn-soft achtergrond + warn-line rand + waarschuwingsicoon — gebruikt in de upload-controleer-flow 2.12/8.15).
- `SchemaRow` (`7:271`): rollen Kop / Regel / Resultaat. Kolombreedtes: Oefening flex-1, Volume 56px, kolom-3 72px, Rust 52px (Kop/Regel) — bij rol Resultaat vervangt een Resultaat-kolom (64px, groen, bold) de Rust-kolom. **Het Figma-kolomlabel is letterlijk "Doel", niet "Intensiteit"** — toon in de UI overal "Doel" (letterlijke Figma-tekst). Het databaseveld/de variabele heet gewoon **`intensity`** (Engels, zoals de code-conventie voorschrijft) — de Nederlandse UI-tekst "Doel" is puur een label/vertaling erboven, geen veldnaam.
- `TabBarCoach` (`7:138`): volgorde **Overzicht · Planning · Chat · Atleten**.
- `TabBarAthlete` (`7:219`): volgorde **Vandaag · Week · Chat · Progressie · Profiel**.

**Niet als losse component in de bibliotheek gevonden** — bouw deze na uit hun daadwerkelijke gebruik in de schermen die ze nodig hebben (tijdens fase 1, per scherm met `get_design_context`), niet uit een aparte showcase: `Panel`, `ListRow`, `Avatar`, `Toggle`, `SegmentedControl`, `Dialog`, `Toast`, `PainScale`, `BodyMap`, `ChatBubble`, `TrainingContextChip`, `Sidebar`.

Een `/dev/components`-pagina toont alle componenten en varianten zodra ze gebouwd zijn.

## Nuances uit Figma sectie 0 (boven op de regels hierboven)

- **Uploaden — volledige scope bevestigd door gebruiker**: naast Excel/CSV (SheetJS, frontend) ook **PDF** en **foto** als bron. PDF-tekst lokaal uitlezen (bv. Composer-package zoals `smalot/pdfparser`), foto's via **lokale OCR** (bv. Tesseract OCR aangeroepen vanaf de server) — geen cloud-OCR-dienst, om privacygevoelige gegevens van minderjarigen niet extern te delen. Dit is groter dan de oorspronkelijke techniek-sectie beschreef; bewust gekozen.
- **Percentages worden per atleet herberekend** vanaf hun eigen PR (bv. Back squat 85% 1RM → kg op basis van de meest recente 1RM-PR van die atleet). Schema-regels slaan dus het percentage/RPE op; het concrete gewicht wordt per atleet afgeleid.
- **Ouder/verzorger-toestemming (< 16 jaar)** loopt via een **e-mailflow** (uitnodiging + bevestiging per mail), niet alleen een toggle in de app.
- **Exacte status-regels** (0.3): "Afgemeld" = vooraf afgemeld door de atleet. "Niet ingevuld" = automatisch 24 uur na de trainingstijd als er nog niets is ingevuld.
- **Presentie-formule** (voor 3.4/8.20): `(Gedaan + Deels) ÷ (Gepland − Afgemeld)`.
- **Prototype-startpunten (0.5)**: 16 benoemde flows (nieuwe gebruiker, terugkerende gebruiker, atleet-vandaag, melding-na-training, widget, wedstrijd-invullen, zonder-internet, training-afgelast, coach-eerste-keer, coach-overzicht, coach-dagsamenvatting, web-inloggen&coach, web-coach-melding, web-atleet, web-atleet-melding, web-training-afgelast) — gebruik deze als checklist voor de Playwright e2e-flows.

## Domein en regels

- Rollen: coach en atleet. Een atleet kan meerdere coaches hebben. Een coach kan ook atleet zijn en wisselt van weergave via Profiel.
- Koppelen: code, uitnodigingslink/QR, of koppelverzoek via naam zoeken.
- De app wordt alleen **vóór en ná** de training gebruikt, nooit tijdens.
- **Eén schemaformaat** voor hardlopen én kracht: elke regel = Oefening · Volume · Intensiteit · Rust. Training = blokken. Per oefening: "alle series gelijk" of "per serie". Na afronden: kolom Resultaat.
- Statussen — training: `Concept` / `Gepubliceerd` / `Afgelast`. Atleet kiest: `Gedaan` / `Deels` / `Gestopt` / `Niet gedaan`. Automatisch: `Afgemeld` / `Niet ingevuld`.
- **"Zo lui mogelijk"** (belangrijkste principe): afronden kan met één tik op "Gedaan" (vanuit Vandaag, melding of widget). Alles behalve status is optioneel. Uitgebreid afronden opent alleen bij Deels/Gestopt/Niet gedaan. Maximaal één herinnering om 21:00. Zonder internet: lokaal opslaan, later versturen.
- Klachten: plek (BodyMap), links/rechts, pijn 1–10, plotseling/geleidelijk. Alleen zichtbaar voor de coaches van die atleet, en alleen met toestemming.
- Privacy: atleten < 16 jaar hebben oudertoestemming nodig (UAVG). Klachtgegevens zijn gezondheidsgegevens → apart, uitdrukkelijk toestemming nodig (rest van de app werkt zonder die toestemming gewoon). Account verwijderen: typ "VERWIJDER" → alles weg binnen 30 dagen. Data downloaden als ZIP.
- Uploaden: Excel/CSV, herkent kolommen Datum/tijd, Oefening, Volume, Intensiteit, Rust. Alleen twijfelgevallen worden gemarkeerd, dan toewijzen aan groepen/atleten en publiceren of als concept bewaren.

## Rechten — afdwingen in de API, niet alleen in de frontend

- Een atleet ziet alleen zijn eigen gegevens.
- Een coach ziet alleen gekoppelde atleten.
- Klachten: alleen zichtbaar voor coaches van die atleet, en alleen met toestemming.
- Elk endpoint controleert dit; voor elke regel bestaat een test (normale invoer, foute invoer, verkeerde gebruiker → 403).

## Niet bouwen

Figma-sectie 7 ("Fase 2 – later": Ochtendcheck, Koppelingen) wordt **niet** gebouwd.
De widget op het beginscherm (sectie 6.3) staat op een lijst voor later — hoort niet bij de PWA.

## Testen

- **API**: PHPUnit tegen `coach-atleet-test`, schone database per test. Per endpoint: normale invoer, foute invoer, rechten (403 voor verkeerde gebruiker).
- **Frontend**: Vitest voor logica (Excel-inlezen, statusregels).
- **E2E**: Playwright tegen `coach-atleet-test` voor de hoofdflows. Dit werkt via een header
  (`X-E2E-Test: 1`, alleen actief bij `APP_ENV=development`, zie `api/index.php`) die
  `DB_NAME` omzet naar `DB_TEST_NAME` vóórdat er verbonden wordt — `e2e/playwright.config.ts`
  stuurt 'm standaard mee voor `page`/`page.request`, maar een los aangemaakte
  `request.newContext()` in een test deelt dat NIET automatisch en moet de header expliciet
  meekrijgen (zie bestaande tests voor het patroon). Op 2026-12-01 bleek dit mechanisme er
  nooit geweest te zijn: 817 neptestgebruikers waren in `coach-atleet` beland (nu
  opgeschoond) — controleer bij twijfel met `SELECT COUNT(*) FROM users` in beide databases
  dat e2e-runs niet weer in de verkeerde terechtkomen.
- Draai de tests na elke wijziging; een fase is pas klaar als alles groen is.

## Les uit een incident (30 nov 2026): geen parallelle agents die code schrijven

Tijdens sectie 4/5 Figma-onderzoek zijn 5 achtergrond-forks parallel gestart met een
expliciete "alleen lezen, geen code" opdracht. Meerdere forks gingen zelf verder dan
gevraagd (één spawnde zelfs eigen implementatie-subagents), en schreven gelijktijdig
naar dezelfde bestanden: 2 migraties kregen hetzelfde nummer (015, opgelost door er één
naar 016 te hernoemen), en 2 controllers (`AthleteTodayController`, `AthleteTrainingController`)
implementeerden onafhankelijk van elkaar dezelfde features (afmelden, week-overzicht,
eerdere trainingen) met verschillende — soms verouderde — aannames over het schema
(`onset` vs. de al-gemigreerde `kind`-kolom). Alles is herleid, samengevoegd en getest
(zie git-historie rond deze datum) voor het verder bouwen ging.

**Regel**: start nooit meerdere achtergrond-agents parallel op hetzelfde deel van deze
repository als ook maar één ervan code zou kunnen schrijven — ook niet als de opdracht
zelf "alleen onderzoek" zegt. Als parallellisatie nodig is, geef elke agent een eigen,
niet-overlappend bestandenbereik, of doe het onderzoek sequentieel.
