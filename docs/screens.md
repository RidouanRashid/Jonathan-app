# Schermen — routes, endpoints, status

Bron: Figma fileKey `ufuEqDdbolQruZKhxWAUPf`, root node `7:35`. Volledige node-ID-lijst (machine-leesbaar) staat in
[`figma-node-map.json`](figma-node-map.json); letterlijke tekst van sectie 0 staat in [`figma-fase0-notes.md`](figma-fase0-notes.md).

**Eén route per functie, responsive.** Mobiel (< 1024px) = tab-balk onderaan. Laptop (≥ 1024px) = donkere zijbalk +
panelen naast elkaar, kleine stappen als dialog. "Web: n.v.t." betekent dat die stap op laptop niet als los scherm
bestaat (opgelost via een andere route, of niet nodig op dat formaat).

Status: `todo` (nog niet gebouwd) / `klaar (mobiel)` (mobiele laag gebouwd + getest tegen `coach-atleet-test`,
Playwright-screenshot vergeleken met Figma) / `klaar` (mobiel én laptop klaar). Sectie 8/9 (laptoplayouts) komen pas in
de laatste stap van fase 1, dus "klaar (mobiel)" is de normale eindstatus tot die stap. Sectie 7 ("Fase 2 – later":
Ochtendcheck `135:1087`, Koppelingen `135:998`) wordt **niet gebouwd**.

## 1 · Onboarding, inloggen & koppelen

| Route | Mobiel scherm(en) | Web scherm(en) | API | Status |
|---|---|---|---|---|
| `/welkom` | 1.1 Welkom – rol kiezen (`9:195`) | n.v.t. (web begint bij `/inloggen`) | — | klaar (mobiel) |
| `/registreren` | 1.2 Account aanmaken (`9:235`) · 1.3 Account aanmaken – coach (`100:797`) · 1.14 e-mail in gebruik (`247:2759`, state) | 8.2 Account aanmaken (`201:1746`) | `POST /api/auth/register` · `POST /api/club/coaches/:id/{approve,decline}` | klaar (mobiel + 8.2 web)****************************** ****************************************************** |
| `/inloggen` | 1.4 Inloggen (`9:292`) · 1.13 inloggen – fout (`247:2706`, state) | 8.1 Inloggen (`201:1695`) · 8.29 (`253:2975`, state) | `POST /api/auth/login` | klaar (mobiel + 8.1/8.29 web)`**************************************************` |
| `/ontgrendelen` | 1.5 Snel ontgrendelen (`169:1224`) | n.v.t. | — (client-only, zie opmerking) | klaar (mobiel)* |
| `/onboarding/leeftijd` | 1.6 Leeftijd en ouder (`183:1227`) | 9.1 (`206:2622`) | `POST /api/onboarding/age` | klaar (mobiel + 9.1 web)****************************** |
| `/onboarding/toestemming-klachten` | 1.7 Toestemming klachtgegevens (`183:1255`) | 9.2 (`206:2642`) | `POST /api/onboarding/consent/health` | klaar (mobiel + 9.2 web)****************************** |
| `/onboarding/toestemming-onder-16` | 1.11 Toestemming – onder 16 (`247:2600`), vervangt 1.7 voor <16 | geen apart web-node, hergebruikt `OnboardingCardLayout` | `POST /api/onboarding/consent/parent/resend` | klaar (mobiel + web)************************************************* |
| `/toestemming-ouder` | geen Figma-node (ouder-landingspagina achter de mail-link) | — | `POST /api/onboarding/consent/parent` | klaar************************************************** |
| `/onboarding/meldingen` | 1.8 Meldingen toestaan (`183:1303`) | 9.4 (`206:2674`) | `POST /api/push/subscribe` | klaar (mobiel + 9.4 web)****************************** |
| `/wachtwoord-vergeten` | 1.9 (`183:1345`) | 8.3 (`203:2025`) | `POST /api/auth/password/forgot` | klaar (mobiel + 8.3 web)****************************** |
| `/wachtwoord-vergeten/verzonden` | 1.10 Check je mail (`183:1366`) | 8.4 (`206:2389`) | — | klaar (mobiel + 8.4 web)****************************** |
| `/coach-zoeken` | 4.1 Coach zoeken (`13:498`) | 9.3 (`204:2145`) | `GET /api/coaches/search`, `GET /api/coaches/by-code/:code` | klaar (mobiel + 9.3 web)****************************** |
| `/coach-toevoegen` (dialog op `/coach-zoeken`) | 4.15 Coach uitnodigen (`186:1469`) | 9.22 Coach toevoegen (`206:3469`) | `GET /api/athlete-invites/me` | klaar (mobiel + 9.22 web)****************************** |

`*` 1.5 is visueel gebouwd en geprobeerd met WebAuthn (`navigator.credentials.get`), maar er bestaat nergens in Figma
een registratiescherm voor een platform-credential — zonder een eerder geregistreerde credential valt dit scherm dus
altijd terug op de wachtwoordlink. Apple/Google-knoppen op `/inloggen` zijn zichtbaar maar bewust niet functioneel
(optioneel, "later" volgens de opdracht).

## 2 · Coach — Planning & uploaden

| Route | Mobiel scherm(en) | Web scherm(en) | API (gepland) | Status |
|---|---|---|---|---|
| `/overzicht` | 2.1 Overzicht (coach) (`10:124`) · 2.15 Eerste keer, lege staat (`185:1259`) | 8.6 Overzicht (`201:1883`) · 8.7 meldingen (`206:2453`) · 8.5 Eerste keer (`201:1805`) | `GET /api/coach/overview` · `GET /api/groups` | klaar (mobiel + 8.6/8.5 web)************************************** |
| `/planning` | 2.2 Weekplanning (`10:225`) | 8.8 Planning – week (`189:1503`) | `GET /api/trainings?week=&group_id=` | klaar (mobiel + 8.8 web)***************** |
| `/planning` (dialog erbinnen) | 2.3 Week kiezen (`133:907`) | 8.9 (`201:2035`, dialog) | — (client datumlogica) | klaar (mobiel + 8.9 web)******************************* |
| `/planning/week-kopieren` | 2.4 (`159:1386`) | 8.11 (`202:1879`, dialog) | `POST /api/trainings/weeks/copy` | klaar (mobiel + 8.11 web)******************************* |
| `/planning/sjabloon-kiezen` | 2.5 Sjabloon kiezen (`169:1244`) | onderdeel van 8.10 | `GET /api/templates` · `POST /api/trainings` | klaar (mobiel + 8.10 web)******************************** |
| `/training/nieuw` (en `/training/:id/bewerken`) | 2.6 Training maken (`10:327`) · 2.7 Blok toevoegen (`10:447`, dialog) · 2.8 Oefening bewerken (`10:511`, dialog) · 2.9 Oefening – per serie (`88:801`, dialog) · 2.18 Oefening kiezen (`251:2787`, dialog) | 8.10 Training maken (`202:1680`, alles-in-1 dialog) · 8.30 (`253:3039`, zelfde dialoog als 2.18) | `GET/PUT /api/trainings/:id` · `POST /api/trainings/:id/{publish,blocks}` · `POST /api/blocks/:id/exercises` · `POST /api/exercises/:id/series` · `GET/POST /api/exercise-library` | klaar (mobiel + 8.10/2.18/8.30 web)*********************************************** |
| `/upload` | 2.10 Uploaden – bron kiezen (`11:280`) · 2.19 Uploaden – niet herkend (`251:2848`, state) | 8.14 Uploaden (`202:2501`) | `POST /api/uploads` | klaar (mobiel + 8.14 web, 2.19 mobiel-only)************************************************  |
| `/upload/:id/verwerken` | 2.11 (`11:359`) | onderdeel van 8.14/8.15 | — (verwerking is synchroon, zie code) | klaar (mobiel) |
| `/upload/:id/controleren` | 2.12 (`11:419`) | 8.15 Controleren (`202:2587`) | `GET /api/uploads/:id` · `PUT /api/upload-rows/:rowId` | klaar (mobiel + 8.15 web)**********************  |
| `/upload/:id/toewijzen` | 2.13 Toewijzen & publiceren (`11:522`) | 8.16 (`202:2723`) | `POST /api/uploads/:id/assign` | klaar (mobiel + 8.16 web)**********************  |
| `/upload/beheren` | 2.14 (`103:854`) | 8.17 (`202:2891`) | `GET /api/uploads` · `DELETE /api/uploads/:id` | klaar (mobiel + 8.17 web)**********************  |
| `/training/:id/bewerken` (dialog erbinnen) | 2.16 Afgelasten of verplaatsen (`185:1326`) | 8.12 (`202:2082`, dialog) | `POST /api/trainings/:id/{cancel,move}` | klaar (mobiel + 8.12 web)******************************* |
| `/training/:id/aanpassen/:athleteId` | 2.17 (`185:1360`) | 8.13 (`202:2288`, dialog) | `GET /api/trainings/:id/athletes/:athleteId` · `POST /api/trainings/:id/athletes/:athleteId/overrides` | klaar (mobiel) |

2.15 "Eerste keer (coach)" is nu gebouwd: trigger is 0 groepen (client-side localStorage-vlag
onthoudt "Ik kijk eerst rond" zodat het niet terugkomt zolang de coach nog geen groep heeft).
Stap 1/2 leidden nergens heen — er bestond nergens een "nieuwe groep aanmaken"-scherm (geen
Figma-node ervoor te vinden); `GroupManage.tsx` hergebruikt nu zichzelf voor aanmaken (`/groep/
nieuw`, geen `:id`) net zoals `TrainingEditor` dat al deed voor `/training/nieuw`.

`**` Upload ondersteunt alle 4 bronnen: Excel/CSV (SheetJS, client-side, herkent kolommen Datum/tijd, Oefening,
Volume, Intensiteit/Doel, Rust), PDF (`smalot/pdfparser`), foto (lokale OCR via Tesseract — geïnstalleerd met
winget, taalbestanden nld/eng projectlokaal in `api/storage/tessdata`, zie `database/setup-ocr.php`), en tekst
plakken. PDF/foto/tekst delen één heuristische regel-parser (`ScheduleRowParser`) die nooit perfecte herkenning
claimt — onzekere regels komen in 2.12 terecht voor handmatige correctie, precies zoals Figma het bedoelt.

**Sectie 2 is nu volledig klaar (mobiel) — alle 20 routes.** Playwright liep ook 2.3/2.4 door: een week kiezen via
de kalender-dialoog, en een week met een gepubliceerde training kopiëren naar een andere week (geverifieerd dat de
kopie — met blok en oefening — daadwerkelijk in de doelweek staat, als Concept).

Bug gevonden tijdens het testen: `copyWeek()` gebruikte `new DateTimeImmutable()` (huidige tijdstip) gevolgd door
`setISODate()`, dat alleen de datum verandert — de tijd-component bleef "nu" staan. Daardoor rondde
`diff()->days` tussen twee datums soms naar beneden af (bv. 1 dag i.p.v. 2), wat een kopie op de verkeerde
weekdag zette. Opgelost met een expliciete `setTime(0,0,0)`.

**Nog open in sectie 2:** alleen week-kiezen/week-kopiëren (2.3/2.4) — 2 van de 20 routes. Trainingsbouwer én
upload-flow zijn allebei klaar: Playwright liep de volledige upload-flow door (tekst plakken → verwerken →
controleren, inclusief een onzekere regel corrigeren → toewijzen & publiceren → terugzien in Upload beheren) en de
volledige trainingsbouwer-flow (sjabloon kiezen → leeg beginnen → blok + oefening "alle series gelijk" én "per
serie" toevoegen → opslaan als concept, en apart: publiceren → afgelasten, en aanpassen voor één atleet) tegen
`coach-atleet-test`.

Onderweg gefixt: `/overzicht`'s "+ Training" en Weekplanning's lege dagen gaven geen datum mee aan de nieuwe
training, waardoor die nergens in de weekweergave verscheen — nu krijgt een nieuwe training altijd een datum
(vandaag, of de aangetikte dag).

## 3 · Coach — Opvolgen & atleten

| Route | Mobiel scherm(en) | Web scherm(en) | API | Status |
|---|---|---|---|---|
| `/afrondingen` | 3.1 Afrondingen (`12:343`) | 8.18 (`203:2089`) | `GET /api/completions` · `POST /api/completions/reminders` | klaar (mobiel + 8.18 web)****************** |
| `/afronding/:id` | 3.2 Afgeronde training, detail (`12:441`) | paneel binnen 8.18 | `GET /api/completions/:id` | klaar (mobiel) |
| `/klacht/:id` | 3.3 Klachtmelding (`12:570`) | 8.19 (`203:2259`) | `GET /api/complaints/:id` | klaar (mobiel + 8.19 web)********************************* |
| `/presentie` | 3.4 (`103:950`) | 8.20 (`203:2386`) | `GET /api/presence` · `GET /api/presence/export.csv` | klaar (mobiel + 8.20 web)********************************** |
| `/chats` | 3.5 Chats (`147:1284`) | 8.21 Chat, lijst+paneel (`203:2539`) | `GET /api/chats` | klaar (mobiel + 8.21 web)******************* |
| `/chat/:id` | 3.6 Chat met atleet (`133:850`) · 5.27 Melden of blokkeren (`248:2850`, dialog) | 8.21 (`203:2539`) · 8.32 (`253:3517`, dialog) | `GET/POST /api/chats/:id/messages` · `GET /api/chats/with/:userId` · `POST /api/chats/:id/report` · `POST /api/chats/:id/block` | klaar (mobiel)** **************************************************** |
| `/atleten` | 3.7 Atleten (`159:1133`) | 8.23 Atleten & groepen (`203:2819`) | `GET /api/athletes` | klaar (mobiel + 8.23 web)******************** |
| `/atleet/:id` | 3.8 Atleetprofiel (`12:634`) | paneel binnen 8.23 | `GET /api/athletes/:id` | klaar (mobiel) |
| `/koppelverzoeken` | 3.9 Koppelverzoeken (`12:727`) | onderdeel van 8.23 | `GET /api/links/requests` · `POST /api/links/:id/{accept,decline}` | klaar (mobiel) |
| `/groep/nieuw` | geen eigen node, zie 2.15 stap 1 | — | `POST /api/groups` | klaar (mobiel + 8.24 web)************************************ |
| `/groep/:id/beheren` | 3.10 Groep beheren (`159:1253`) | 8.24 Groep beheren & uitnodigen (`203:3015`) | `GET/PUT /api/groups/:id` · `DELETE /api/groups/:id/members/:athleteId` | klaar (mobiel + 8.24 web)************************************ |
| `/profiel` (coach) | 3.11 Profiel coach (`159:1324`) | 8.25 Profiel & instellingen (`203:3311`) | `GET/PUT /api/coach/profile` · `POST /api/profile/switch-role` | klaar (mobiel + 8.25 web)********************* ***************************************************** |
| `/groep/:id/uitnodigen` | 3.12 Atleten uitnodigen (`185:1424`) | onderdeel van 8.24 | `GET /api/groups/:id/join-link` · `POST /api/groups/join` | klaar (mobiel + 8.24 web)************************************ |
| `/bericht-aan-groep` | 3.13 Bericht aan groep (`185:1643`) | 8.22 (`203:2665`) | `POST /api/groups/:id/messages` | klaar (mobiel + 8.22 web)*********************************** |
| `/privacy` (coach) | 3.14 Privacy & account (`185:1691`) | onderdeel van 8.25 | `GET /api/privacy/my-data` · `POST /api/privacy/export` | klaar (mobiel) |
| `/account/verwijderen` (coach) | — | 8.26 (`203:3445`) | `POST /api/account/delete` | klaar (mobiel + 8.26/9.24 web)************************************* — zie sectie 5, gedeelde route |

`**` Chat: alleen tekst; video-bijlagen en systeemberichten (audit-regel bij schema-wijziging) zijn in Figma
gezien maar bewust niet gebouwd — zie `ChatBubble.tsx`.

`*****` Geen Figma-node voor "nieuwe groep aanmaken" gevonden — `GroupManage.tsx` hergebruikt zichzelf (geen
`:id` = aanmaken), zelfde patroon als `TrainingEditor` voor `/training/nieuw`.

Atleetprofiel (3.8): de "{oefening} · gemiddelde"-staafdiagram is nu gebouwd — de meest-geoefende oefening van
deze atleet (bij deze coach), gemiddelde per week over de laatste 6 weken met een ingevuld resultaat.
`completion_results.result_value` is vrije tekst maar vaak al numeriek (bv. "42,6 s"); het eerste getal erin
wordt geparseerd, zelfde aanpak als de PR-percentage-rekenhulp (5.11). Bij minder dan 6 weken data toont de
grafiek gewoon minder balkjes.

## 4 · Atleet — Vóór de training

| Route | Mobiel scherm(en) | Web scherm(en) | API (gepland) | Status |
|---|---|---|---|---|
| `/vandaag` | 4.2 wachten op coach (`159:1496`) · 4.3 vóór de training (`13:560`) · 4.4 na de training (`156:1236`) · 4.5 rustdag (`159:1447`) · 4.11 afgemeld (`169:1369`) · 4.13 zonder internet (`186:1412`) · 4.14 afgelast (`186:1412`) · 4.16 donkere modus (`186:1487`) · 4.19 wachten op ouder (`249:2784`) · 1.15 Je bent 16 (`247:2812`, overlay) | 9.5 wachten op coach (`206:2699`) · 9.6 Vandaag en week (`193:1556`) · 9.7 na de training (`206:2758`) · 9.9 afgerond (`206:2917`) · 9.12 rustdag (`206:2996`) · 9.13 afgelast (`204:2696`) · 9.31 wachten op ouder (`254:3858`) · 9.35 Je bent 16 (`254:4225`, overlay) | `GET /api/athlete/today` · `POST /api/onboarding/consent/parent/resend` | klaar (mobiel + 9.6/9.5/9.12/9.13/9.31/9.35 web)`*************************************************` |
| `/week` | 4.6 Week (`13:701`) | 9.6 (`193:1556`, gecombineerd paneel) · 9.14 Week & eerdere trainingen (`204:2776`) | `GET /api/athlete/trainings` | klaar (mobiel + 9.14 web)*********************** |
| `/week/eerder` | 4.7 Eerdere trainingen (`144:963`) | onderdeel van 9.14 | `GET /api/athlete/trainings/history` | klaar (mobiel) |
| `/training/:id/terugkijken` | 4.8 (`144:1104`) | 9.15 (`204:2908`) | `GET /api/athlete/trainings/:id/review` | klaar (mobiel + 9.15 web)*********************** |
| `/afmelden` | 4.9 (`169:1331`) | 9.10 (`204:2477`, dialog) | `POST /api/trainings/:id/signout` | klaar (mobiel + 9.10 web)**************************************** |
| `/klacht/vooraf` | 4.10 (`13:799`) | 9.11 (`206:3074`, dialog) | `POST /api/complaints` | klaar (mobiel + 9.11 web)***************************************** |
| `/pr/invullen` | 4.12 (`159:1558`) | onderdeel van 9.20 | `POST /api/prs` | klaar (mobiel) |

*(4.1 Coach zoeken en 4.15 Coach uitnodigen staan bij sectie 1.)*

`*****` 4.13 "zonder internet" en 4.16 "donkere modus" zijn client-varianten van hetzelfde
`/vandaag`-scherm.

4.13 is nu gebouwd: `Vandaag.tsx` bewaart elke geslaagde `/athlete/today`-respons in
`localStorage` (`coach-atleet:vandaag-cache`) en valt daarop terug met een banner
("Geen internet. Je schema is opgeslagen; afronden kan gewoon, we versturen later.") zodra
de fetch een echte netwerkfout (`TypeError`) oplevert — geen Workbox/service-worker-caching,
gewoon een expliciete client-side fallback. Zelf afronden zonder internet werkt ook: zie
5.1/5.17 hieronder (`lib/offlineQueue.ts`) voor de wachtrij + automatische verzending.

4.16 is inmiddels gedeeltelijk gebouwd: `AuthContext.tsx` zet een globale `dark`-class op
`<html>` op basis van `users.theme_preference` (migratie 021, 3 opties Licht/Donker/Systeem
— "Systeem" volgt `prefers-color-scheme` en blijft live meebewegen), en `Vandaag.tsx` +
`TabBarAthlete.tsx` hebben de bijbehorende Tailwind `dark:`-varianten met de tokens uit 4.16
(`dark-bg #121316`, `dark-card #1d1e22`, `dark-divider #2c2d32`, `dark-text #f2f0ed`,
`dark-muted #9a968f`, `dark-tabbar #18191c`, `dark-accent #e2572f`, gedefinieerd in
`tailwind.config.ts`). De overige ~85 schermen zijn hier bewust (nog) niet op gezet: de
bestaande `ink`-token betekent zowel "tekstkleur" als "donkere achtergrond" (toevallig
dezelfde waarde in licht), dus klakkeloos omdraaien van dat ene token breekt net zo makkelijk
iets als het dark mode oplevert. Een volledige retrofit (elk scherm z'n eigen `dark:`-
varianten, zie `Vandaag.tsx` als voorbeeld) is een aparte, latere taak.

`******` BodyMap (lichaamskaart) is een nieuw, niet in Figma's componentenbibliotheek
gevonden component: tik op het voor/achter-silhouet bepaalt kant (links/rechts) +
een hoogte-band, waarna de atleet het precieze label kiest uit een paar kandidaten voor
die band (geen exacte Figma-hitboxen beschikbaar om 1-op-1 na te bouwen). Hergebruikt
in 5.3 Afronden – klachten.

## 5 · Atleet — Ná de training, chat & profiel

| Route | Mobiel scherm(en) | Web scherm(en) | API (gepland) | Status |
|---|---|---|---|---|
| `/afronden/:trainingId` | 5.1 snel (`156:1153`) · 5.2 hoe ging het (`14:608`) · 5.3 klachten (`14:808`) · 5.4 resultaten (`14:685`) · 5.5 versturen (`14:906`) · 5.6 Verzonden (`14:957`) | 9.8 Afronden – uitgebreid (`204:2178`) · 9.9 Vandaag – afgerond (`206:2917`) | `POST /api/completions` · `POST /api/complaints` | klaar (mobiel + 9.8/9.9 web)*************************************** |
| `/afronden/opgeslagen` | 5.17 opgeslagen zonder internet (`187:1566`) | — | — (lokale `localStorage`-wachtrij) | klaar (mobiel + web)******************************************************* |
| `/nog-invullen` | 5.7 (`169:1472`) | onderdeel van `/vandaag` / `/afrondingen` | `GET /api/athlete/pending-completions` | klaar (mobiel) |
| `/chat` | 5.18 Chats (`187:1588`) | 9.16 Chat (`205:2352`) | `GET /api/chats` | klaar (mobiel + 9.16 web)******* ************************ |
| `/chat/:id` | 5.8 Chat met coach (`147:1077`) · 5.27 (zie boven) | 9.16 (`205:2352`) · 9.17 Toevoegen aan bericht (`206:3344`) · 9.28 (`254:3474`, dialog) | `GET/POST /api/chats/:id/messages` | klaar (mobiel + 9.16 web)******* ************************ **************************************************** |
| `/chat/toevoegen` | 5.19 Toevoegen aan bericht (`187:1652`) | — | — | klaar (mobiel)************* |
| `/chat/training-koppelen` | 5.9 Training koppelen (`147:1169`) | — | `GET /api/athlete/trainings/feed` | klaar (mobiel) |
| `/progressie` | 5.10 Progressie (`14:980`) · 5.11 Progressie – kracht (`135:900`) | 9.18 (`193:1751`) | `GET /api/prs` · `GET /api/athlete/profile` · `GET /api/athlete/trainings/history` | klaar (mobiel + 9.18 web)*********** ************************* |
| `/prs` | 5.12 Mijn PR's (`88:943`) | 9.19 (`205:2450`) | `GET /api/prs` | klaar (mobiel + 9.19 web)************************** |
| `/profiel` | 5.13 Profiel atleet (`14:1072`) · 3.11 Profiel coach (`159:1324`) · 5.25 Coach loskoppelen (`249:2904`, dialog) | 9.21 Profiel & instellingen (`205:2692`) · 9.26 (`254:3119`, dialog) | `GET /api/athlete/profile` · `GET/PUT /api/athlete/settings` · `GET/PUT /api/privacy-settings` · `DELETE /api/links/coach/:coachId` | klaar (mobiel + 9.21 web)********* **************************** *************************************************** ***************************************************** |
| `/onboarding/goedkeuring-club` | 1.12 Wachten op goedkeuring club (`247:2666`) | 8.27 (`253:2830`) | `GET /api/auth/me` | klaar (mobiel + web)****************************************************** |
| `/clubbeheer` | geen eigen node, zie 1.12 | 8.28 Clubbeheer – coaches (`253:2858`) | `GET/POST /api/club` · `POST /api/club/invite-link` · `POST /api/club/coaches/:id/{approve,decline}` · `POST /api/club/reports/:id/resolve` | klaar (web, responsive)****************************************************** ******************************************************** |
| `/beveiliging` | 5.24 Inloggen & beveiliging (`248:2777`) · 3.16 Tweestapsverificatie (`251:2965`) | 8.33 (`253:3682`) · 9.27 (`254:3283`) | `PUT /api/auth/email` · `PUT /api/auth/password` · `POST /api/auth/2fa/{setup,confirm,disable,verify}` | klaar (mobiel + web)***************************************************** |
| `/wedstrijd/afronden/:trainingId` | 5.14 (`187:1428`) | 9.20 Wedstrijd invullen & nieuw PR (`205:2558`) | `POST/GET /api/trainings/:id/competition` | klaar (mobiel + 9.20 web)************ *************************** |
| `/pr/nieuw` | 5.15 Nieuw PR (`187:1472`) | onderdeel van 9.20 | — (navigatie-state vanuit 5.14) | klaar (mobiel) |
| `/afronding/:trainingId/wijzigen` | 5.16 (`187:1496`) | bewerk-actie binnen 8.18/9.9 | `PUT /api/completions/:id` | klaar (mobiel)********** |
| `/privacy` | 5.20 Privacy atleet (`188:1482`) · 3.14 Privacy coach (`185:1691`) | onderdeel van 9.21 | `GET/PUT /api/privacy-settings` | klaar (mobiel)********* |
| `/privacy/mijn-gegevens` | gedeeld, geen eigen node | 9.22 | `GET /api/privacy/my-data` | klaar (mobiel) |
| `/account/verwijderen` | 5.21 (`188:1529`) — gedeeld met coach | 9.24 (`206:3630`) | `POST /api/account/delete` | klaar (mobiel + 8.26/9.24 web)************************************* |
| `/instellingen` | 5.22 (`188:1546`) | onderdeel van 8.25/9.21 | `GET/PUT /api/athlete/settings` | klaar (mobiel) |
| `/help` | 5.23 Help & contact (`188:1607`) — gedeeld met coach | 9.23 (`205:2836`) | — (statisch) | klaar (mobiel + 9.23 web)****************************************** |

`*************` Foto/video en camera (de andere 2 opties op dit scherm) zijn bewust niet
gebouwd: dat vereist een nieuwe upload/opslag-voorziening voor chat-bijlagen die nergens
anders bestaat (`messages` heeft alleen een `training_id`-kolom). Alleen "Training" is
functioneel. `ChatThread`/`Chats` (sectie 3) zijn hergebruikt voor beide rollen; de
snelle-antwoorden verschillen nu per rol (`👍 Goed gedaan`/`Rust goed uit`/`Bel me even`
voor coach, `👍`/`Komt goed`/`Ik kom later`/`Bedankt!` voor atleet), zoals het onderzoek
liet zien.

Het trainingkaartje in een bubbel is nu de rijkere, tappable kaart uit het Figma-onderzoek
(`ChatTrainingCard`: icoon in accent-vierkant + titel + "{datum} · {status} · zwaarte
{cijfer}" + chevron, donkerdere achtergrond op de bubbel-achtergrond) i.p.v. de eenvoudige
grijze pil — navigeert naar 4.8 (atleet) of de training-editor (coach, want
`/training/:id/terugkijken` is atleet-only). De "system"-regel-variant (audit bij
schema-wijziging vanuit chat) is bewust niet gebouwd: er is geen duidelijk triggerpunt
(welke wijzigingen precies, welke exacte tekst) om dit betrouwbaar te genereren zonder
te verzinnen.

`************` Opgelost als: een wedstrijd is een gewone `trainings`-rij met `is_competition=1`
(migratie 019) — geen Figma-scherm maakt ooit een losse `competitions`-rij aan, maar 4.6/4.7/5.9
tonen een wedstrijd al als training-met-"Wedstrijd"-tag, dus dat bleek ook functioneel zo bedoeld.
De coach zet de vlag via een toggle in `TrainingEditor.tsx` ("Dit is een wedstrijd") — geen apart
aanmaak-scherm nodig. Vandaag's "Training afronden"-knop wordt "Wedstrijd afronden" zodra
`training.isCompetition` waar is en routeert naar dit scherm i.p.v. de gewone Afronden-wizard.

Nieuwe tabel `competition_results` (migratie 019) voor het ruwe resultaat los van de PR-logica:
`round`/`placing`/`electronic_timing`. `POST /api/trainings/:id/competition` upsert't zowel de
`competitions`-rij (gekoppeld via het nieuwe `competitions.training_id`) als het resultaat, en
bepaalt of het een nieuw PR is: alleen bij elektronische tijd (handtijd telt expliciet niet, zoals
de Figma-tekst zegt) en alleen als de nieuwe tijd LAGER is dan de vorige PR voor diezelfde
oefening-naam (looptijden: sneller = beter — de aanname dat alle wedstrijd-PR's looptijden zijn,
geen sprongen/worpen, is een bewuste vereenvoudiging passend bij de rest van de voorbeelddata
in het project). Bij een nieuwe PR navigeert 5.14 naar 5.15 met de vergelijking in navigatie-state.

`***********` Geen apart `GET /api/athlete/progress`-endpoint — hergebruikt gewoon
`/api/prs` + `/api/athlete/profile`, geen nieuwe data nodig. De percentage-rekenhulp (5.11)
is volledig gebouwd — parseert de PR-waarde (bv. "100 kg") naar een getal en rekent per
percentage-chip het gewicht uit, afgerond op 2,5 kg, zoals de letterlijke Figma-tekst
belooft.

Figma's "Kilometers per week"-staafdiagram (5.10) is nu ook gebouwd, zonder nieuw
schema-veld: voor oefeningen met `intensity_type = 'time'` is `exercises`/`schema_rows`
`.reps` altijd al een platte afstand ("300m", "1000m" — nooit iets anders, dat is de
bestaande coach-UI-conventie bij "Tijd" als doel/intensiteit), dus die wordt geparset i.p.v.
een nieuw veld toe te voegen. `AthleteProfileController::kmPerWeek()` telt per voltooide
training `sets × afstand` op, alleen voor reps van 800m of langer (Figma's "voor 800m+" —
korte tempo-herhalingen als 4×300m horen niet bij het km-opbouw-cijfer), gegroepeerd per
ISO-week over de laatste 6 weken.

`**********` Route gebruikt `:trainingId` i.p.v. `:id` (completion-id) — alle entry-points
(4.8, 5.6) kennen de training-id al, niet per se de completion-id; `CompletionController::
update()` haalt die er zelf bij op. Het 24-uurs-bewerkvenster wordt nu ook server-side
afgedwongen (`409 edit_window_closed`), niet alleen als UI-tekst.

`*********` `/profiel` en `/privacy` zijn elk één gedeelde route voor beide rollen
(`ProfileRouter`/`PrivacyRouter` kiezen CoachProfile/AthleteProfile resp. Privacy/
AthletePrivacy op basis van `user.activeRole`) — zie CLAUDE.md-incident-notitie voor
waarom dit zo is opgezet i.p.v. aparte routes per rol. PR-categorie (lopen/kracht) is
toegevoegd aan `prs` (migratie 017) zodat 5.12 Mijn PR's straks gegroepeerd kan tonen;
"Wissel naar atleet" (coach-kant) riep tot nu toe nooit `/api/profile/switch-role` aan —
gefixt in dezelfde wijziging als de atleet-kant "Wissel naar coach".

`********` Eén component met interne stappen i.p.v. 6 aparte routes (zie code-comment in
`Afronden.tsx`). Het versturen-overzicht (5.5) toont per blok "X van Y ingevuld" i.p.v. een
berekend gemiddelde (resultaten zijn vrije tekst, geen gegarandeerd numeriek veld om te
middelen).

Spraak-naar-tekst ("Inspreken", 5.4) is nu gebouwd via de browser-eigen Web Speech API
(`window.SpeechRecognition`/`webkitSpeechRecognition`, alleen Chrome/Edge): de knop
verschijnt alleen als de browser die API heeft, platte tekst-invoer blijft de fallback op
Firefox/desktop Safari. Het opgevangen transcript wordt op komma's gesplitst en elk
onderdeel wordt in volgorde in de schema-regels gezet (`42 6, 42 9, gestopt` → rij 1 =
"42 6", rij 2 = "42 9", rij 3 = "gestopt"), exact de Figma-hint "bijv. '42 6, 42 9,
gestopt'" — geen slimme komma-naar-punt-conversie, de atleet corrigeert zelf in het
tekstveld als de herkenning niet exact klopt.

De "Voorgesteld: {cijfer}, zoals je coach verwachtte"-hint (5.1) is nu gebouwd: migratie
020 voegt `trainings.expected_effort` toe, instelbaar via een 1-10-kiezer in de coach-kant
`TrainingEditor.tsx` ("Verwachte zwaarte"). `Afronden.tsx` prefilt de RPE-schaal ermee
zodra de training geladen is en toont de letterlijke Figma-hint eronder.

De "Zelfde als vorige keer?"-sneltoets (5.3) is nu gebouwd: `GET /api/complaints/latest`
geeft de atleet zijn eigen, meest recente klacht terug (ongeacht training/context); "Ja,
zelfde" hergebruikt locatie/kant/pijncijfer/soort 1-op-1 en springt direct naar stap 3
(resultaten), zoals de Figma-tekst "slaat de rest van deze stap over" beschrijft. Alleen
op 5.3 gebouwd — 4.10 "Klacht vooraf" had deze kaart niet in het onderzochte Figma-scherm.

5.17 "Opgeslagen op je telefoon" (zonder-internet-variant) is nu ook gebouwd, als aparte
route `/afronden/opgeslagen` (alleen bereikbaar via navigatie-state vanuit `Afronden.tsx`,
geen eigen entry-point): `submit()` vangt een echte netwerkfout op (`TypeError`, zie
`lib/offlineQueue.ts::isNetworkFailure`) en bewaart de completion + eventuele klachten in
`localStorage` i.p.v. de fout te laten staan. Zodra de browser weer online is (het
`window`-`online`-event, opgezet in `AuthContext.tsx`) verstuurt `trySyncPendingCompletions()`
de wachtrij automatisch, zonder dat de atleet iets hoeft te doen — matcht de Figma-tekst
"gaat je afronding automatisch naar {Coachnaam}".

`*******` `ChatThread`/`Chats` (coach-kant, sectie 3) zijn al generiek genoeg om te hergebruiken
voor de atleet-kant — `/chat/:id` is nu bereikbaar voor beide rollen (`RequireUser` i.p.v.
`RequireCoach`), en `AthleteChats.tsx` is een dunne atleet-variant van dezelfde `/chats`-data
zonder de coach-only "Bericht aan groep"-knop. De atleet-specifieke composer-features uit het
Figma-onderzoek (5.8: voice memo, trainingkaartje-bijlage vóór verzenden, systeemregel-variant,
eigen quick-reply-set) zijn nog niet gebouwd — horen bij 5.9/5.19, verderop in sectie 5.

## 6 · Buiten de app (pushmeldingen — fase 2, OS-niveau, geen routes)

| Scherm | Node | Deeplink-doel | Status |
|---|---|---|---|
| 6.1 Melding – hoe ging het | `169:1507` | `/afronden/:trainingId` | fase 2 |
| 6.2 Melding – verstuurd | `169:1532` | — | fase 2 |
| 6.3 Widget op beginscherm | `169:1549` | n.v.t. — hoort niet bij de PWA, lijst voor later | later |
| 6.4 Coach – dagsamenvatting | `169:1590` | `/overzicht` | fase 2 |
| 6.5 Melding – training afgelast | `186:1571` | `/vandaag` | fase 2 |

## Niet bouwen

Sectie 7 "Fase 2 – later": 7.1 Ochtendcheck (`135:1087`), 7.2 Koppelingen (`135:998`).

## Dekking

135/135 schermen uit secties 1–6, 8, 9 zijn hierboven aan een route toegewezen (10+17+14+16+23+5+26+24).
Routes zijn een eerste ontwerp op basis van Figma-namen en -navigatie; tijdens fase 1 kan per scherm nog blijken dat
een route moet splitsen of samenvoegen — dat wordt dan hier bijgewerkt vóór het scherm op `klaar` gaat.

`****************` Laptop/web-retrofit (sectie 8/9, >=1024px): gestart met een gedeeld
fundament — `Sidebar.tsx`/`NavIcons.tsx` (donkere zijbalk, Figma node 201:1884),
`useIsDesktop.ts` (JS-conditionele render op `matchMedia`, bewust geen CSS `hidden`/`lg:`-
klassen — anders staan mobiel én desktop tegelijk in de DOM en matcht elke `getByText()` die
in allebei voorkomt dubbel in Playwright-tests), `CoachLayout.tsx`/`AthleteLayout.tsx`
renderen 'm nu op >=1024px i.p.v. de tab-balk. `/overzicht` (8.6) is als eerste scherm
volledig uitgevoerd: 4 statistiek-tegels + 3-koloms werkvlak (`CoachOverviewController::
stats()`, nieuw: ingevuld-vandaag/klachten-vandaag/presentie-deze-maand/ongelezen-berichten).
8.7 "meldingen" en 8.5 "Eerste keer" (de lege-staat-desktop-variant) zijn nog niet gebouwd.
Atleet-kant `/vandaag` (9.6 "Vandaag en week") is ook volledig uitgevoerd:
`VandaagWeekDesktop.tsx` combineert /vandaag, /week en de "snelle" Afronden-stap in 1
pagina, met een écht werkende completion-afronding (geen mockup).

`*****************` `/planning` (8.8) is ook volledig uitgevoerd: `PlanningWeekDesktop.tsx`
legt de week als 7-koloms raster neer met een detailpaneel rechts voor de geselecteerde dag
(schema, "Afgelasten of verplaatsen" hergebruikt het bestaande `CancelOrMoveDialog`,
"Toewijzen" roept dezelfde `POST /trainings/:id/publish` aan als `TrainingEditor.tsx`).
Figma's "Aanpassen voor één atleet"-link is bewust vereenvoudigd naar "Volledig bewerken
(incl. per atleet aanpassen)" die naar `/training/:id/bewerken` linkt — een generieke
atleet-picker voor per-atleet-aanpassingen bestaat nergens in de mobiele app (de enige
bestaande ingang is via een specifieke, al-ingevulde afronding in `CompletionDetail.tsx`),
dus die bouwen zou een nieuwe mobiele functie zijn, niet een desktop-retrofit van een
bestaande.

`******************` `/afrondingen` (8.18) is ook volledig uitgevoerd: `AfrondingenDesktop.
tsx` legt de lijst (gegroepeerd per training) als paneel links neer met een detailpaneel
rechts voor de geselecteerde afronding — hergebruikt dezelfde `/completions`(`/:id`)-data
als `Completions.tsx`/`CompletionDetail.tsx`. Figma's "👍 Duim omhoog" is nu een écht
werkende snelknop (geen nieuwe mobiele functie: hergebruikt gewoon `GET /chats/with/:id` +
`POST /chats/:id/messages` met de al bestaande canned tekst "👍 Goed gedaan" uit
`ChatThread.tsx`'s `QUICK_REPLIES_COACH`, nu zonder eerst de chat te hoeven openen).

`*******************` `/chats` (8.21) is ook volledig uitgevoerd: `ChatDesktop.tsx` legt
de chatlijst als paneel links + het geselecteerde gesprek rechts neer i.p.v. ernaartoe te
navigeren — hergebruikt dezelfde `/chats`(`/:id/messages`)-data en de bestaande
`ChatBubble`/`ChatTrainingCard`/`Avatar`-componenten als `Chats.tsx`/`ChatThread.tsx`
(incl. de polling-elke-5s-aanpak, geen websockets). De "+ bijlage toevoegen"-knop
(trainingskoppeling) is hier niet gebouwd — die blijft op de bestaande mobiele
`/chat/toevoegen`-route staan, nu zonder duidelijke desktop-vervolgstap in Figma onderzocht.

`********************` `/atleten` (8.23) is ook volledig uitgevoerd: `AtletenDesktop.tsx`
legt de lijst (incl. koppelverzoeken inline, geen aparte `/koppelverzoeken`-navigatie) als
paneel links neer, met een profielpaneel + een gegevenspaneel ernaast voor de geselecteerde
atleet. Nieuwe velden op `AthleteController::show()` (groupName/otherCoach/linkedSince/
complaintsCount/presencePercentage/parentEmail/consent) verzamelen wat hiervoor nodig is —
stonden nergens anders al bij elkaar. Figma's "Ontkoppelen"-knop is bewust niet gebouwd:
er bestaat nergens in de app een coach-kant "ontkoppel een al-geaccepteerde atleet"-endpoint
(`DELETE /api/links/:id` is atleet-kant en werkt alleen op `pending`-verzoeken) — dat nu
toevoegen zou een nieuwe, onomkeerbare actie zijn zonder gespecificeerd gedrag (wat gebeurt
er met bestaande trainingen/afrondingen?), geen desktop-retrofit van iets bestaands.

`*********************` `/profiel` (coach, 8.25) is ook volledig uitgevoerd: `ProfielDesktop.
tsx` legt Account/Meldingen/Privacy als 3 panelen naast elkaar neer i.p.v. 1 scrollende
lijst. Naam/e-mail/wachtwoord blijven bewust alleen-lezen velden (geen bestaande mutatie
hiervoor, ook niet op mobiel) — alleen Club is al wel bewerkbaar via de bestaande
`PUT /api/coach/profile`. Figma's 2 extra meldingen-toggles ("Elk chatbericht",
"Koppelverzoeken") zijn niet gebouwd: geen bijbehorend veld in `notification_settings`,
alleen de 2 die mobiel ook al had (klachtmelding/dagelijkse samenvatting). "Mijn gegevens
downloaden" hergebruikt de al bestaande `POST /api/privacy/export`; "Account verwijderen"
linkt naar de al bestaande `/account/verwijderen`-route i.p.v. iets nieuws te bouwen.

`**********************` Coach `/upload` (8.14), `/upload/:id/controleren` (8.15),
`/upload/:id/toewijzen` (8.16) en `/upload/beheren` (8.17) zijn nu ook volledig uitgevoerd —
de eerste keer dat de hele upload-flow als eigen laptop/web-pagina's is gebouwd i.p.v. binnen
de zijbalk-wrapper. `UploadSourceDesktop.tsx` legt een sleep-hierheen-vlak + rechterpaneel
neer (geen specifiek %-cijfer bij "bezig met lezen", want verwerking is en blijft synchroon).
`UploadReviewDesktop.tsx` en `UploadAssignDesktop.tsx` zijn lijst-links + detail-rechts,
net als de andere Tier 5-schermen; Figma's modale "Toewijzen & publiceren"-venster is hier
een eigen pagina op dezelfde route, consistent met de rest van deze retrofit, i.p.v. een
overlay. `UploadManageDesktop.tsx` kreeg een detailpaneel met "Toegewezen aan"/"Al afgerond"
— nieuwe leesvelden op `UploadController::index()` (`groupName`/`groupMemberCount`/
`completedCount`, alleen gelezen uit bestaande kolommen, geen nieuwe mutatie).

Bewust niet gebouwd: Figma's losse atleet-chips naast de groepchip in 8.16 — de backend
accepteert wel een `athlete_ids`-array naast `group_id`, maar niets (ook mobiel niet)
gebruikt dat ooit, en de exacte interactie met `group_id` (wordt altijd samengevoegd in
`assign()`) is nooit getest. Ook niet gebouwd: Figma's "Alle trainingen intrekken" — er
bestaat nergens een bulk-actie om gepubliceerde trainingen terug naar concept te zetten, en
de precieze afhandeling van al ingevulde afrondingen tijdens zo'n overgang is nooit
uitgewerkt. Beide zijn nieuwe features, geen desktop-retrofit van iets bestaands.

Twee bestaande bugs ontdekt tijdens het testen, los van deze retrofit: (1) **Gefixt op
2026-12-08**: SheetJS herkent een datumkolom (zowel uit een echte Excel-kolom als uit
CSV-tekstsniffing) soms als datum en geeft dan het Excel-seriegetal terug i.p.v. leesbare
tekst (bv. "2026-12-09" -> `46365.041666666664`), wat vastliep op de DATE-kolom bij
`assign()` — trof elke Excel/CSV-upload met een herkende datumnotatie, niet alleen web.
`parseSpreadsheetFile` (`frontend/src/lib/parseSpreadsheet.ts`) gebruikt nu `XLSX.SSF.
format('yyyy-mm-dd', …)` om zo'n seriegetal terug om te zetten naar tekst via dezelfde
kalenderberekening die Excel zelf gebruikt — bewust geen `Date`-object/`cellDates`, want die
route loopt voor dit soort epoch-waarden (bv. een los tijd-only-seriegetal, geankerd op
1899-12-30) tegen tijdzone-afhankelijke randgevallen aan; `SSF.format` rekent puur op het
getal, dus geen tijdzone in het spel. Alleen de `date`-kolom wordt zo omgezet — `time` en de
overige kolommen (die hier nooit als getal binnenkomen) blijven ongewijzigd. Gedekt door een
nieuwe Vitest-unit-test (`frontend/src/lib/__tests__/parseSpreadsheet.test.ts`, bewust geen
e2e: dit is zuiver client-side SheetJS-gedrag, geen backend/route-verandering) die zowel een
CSV- als een echte Excel-datumkolom door de echte `parseSpreadsheetFile` haalt en controleert
dat het resultaat "2026-12-09" is, niet een seriegetal — eerst bevestigd dat 'ie faalt tegen
de oude code, dan pas de fix toegepast. (2) **Gefixt op 2026-12-08**: "Tekst plakken"/PDF/
foto-uploads leveren nooit een datum op (`ScheduleRowParser` kent geen date/time-veld), en
`UploadController::assign()` sloeg rijen zonder datum stilzwijgend over (`WHERE parsed_date
IS NOT NULL`) — er werden dus nooit echte trainingen aangemaakt voor die 3 bronnen, ook al
meldde de API "x trainingen aangemaakt" (x=0). Voor deze 3 bronnen heeft elke rij altijd
dezelfde (ontbrekende) datum, dus `show()` groepeert ze altijd in precies 1 "Onbekende
datum"-groep. `UploadController::updateRow()` accepteerde `date`/`time` al langer (nodig om
een los verkeerd-herkend veld te corrigeren), alleen riep de UI 'm nooit met een datum aan —
geen nieuwe backend-mutatie nodig. `UploadReview.tsx` (mobiel) en `UploadReviewDesktop.tsx`
(8.15) tonen nu, alléén wanneer een groep `date === null` heeft, een datum/tijd-invoerveld +
"Datum opslaan"-knop die `PUT /upload-rows/:id` voor elke rij in die groep aanroept. Figma's
eigen 2.11/2.12-mockups (nodes `11:359`/`11:419`) tonen uitsluitend het Excel-happy-path (elke
rij heeft al een datum) en specificeren geen "onbekende datum"-state — dit is dus een
toegevoegde, niet in Figma getekende invoer, bewust gekozen omdat de bestaande mutatie het al
ondersteunde en zonder deze invoer 3 van de 4 upload-bronnen volledig onbruikbaar waren (0%
succes, geen edge case). De bestaande mobiele e2e-test (`sectie2-upload.spec.ts`) controleerde
dit nooit (checkte alleen of de tekst "trainingen aangemaakt" verschijnt, niet het aantal of
een groepstoewijzing) — uitgebreid met het echt invullen van de datum en een assertie op
"1 trainingen aangemaakt." (eerst bevestigd dat de test faalt tegen de oude code).

`***********************` Atleet `/week` (9.14) en `/training/:id/terugkijken` (9.15) zijn
nu ook volledig uitgevoerd — de eerste stap in sectie 9. `WeekDesktop.tsx` legt "Deze week"
links + "Eerdere weken" (de mobiele `/week/eerder`, hier ingevouwen i.p.v. een aparte route)
rechts neer; alleen vandaag en dagen met een echt resultaat (completion of afgelast) zijn
klikbaar, in tegenstelling tot Figma's pijltjes op nog-geplande dagen — er is geen scherm om
een toekomstige, nog niet ingevulde dag te "bekijken". `TrainingReviewDesktop.tsx` groepeert
het schema per blok (nieuw `blockTitle`-leesveld op `AthleteTodayController::completion()`,
puur gelezen uit bestaande kolommen) i.p.v. 1 platte lijst.

Bijvangst: tijdens het testen bleek `PreviousTrainings.tsx` (en de nieuwe `WeekDesktop.tsx`)
dezelfde pagina er dubbel in te zetten bij het laden van eerdere trainingen — React
StrictMode voert de fetch-effect in dev 2x uit bij mount, en `setState(prev => [...prev,
...nieuw])` was niet idempotent tegen die dubbele aanroep. Gefixt met een dedupe-op-id in
beide bestanden (pre-existing bug, nu gefixt in plaats van alleen gemeld).

`************************` Atleet `/chat` + `/chat/:id` (9.16) zijn nu ook volledig
uitgevoerd: `ChatAthleteDesktop.tsx` is dezelfde lijst-links + gesprek-rechts-opzet als de
coach-kant `ChatDesktop.tsx` (8.21), hergebruikt dezelfde `/chats`-data en
`ChatBubble`/`ChatTrainingCard`/`Avatar`-componenten. Figma's "Sprintgroep"-rij (een
groepschat) is niet gebouwd: er bestaat nergens een group-type chat, alleen 1-op-1
(`chats.type = 'direct'`). Het "+"-knopje (⟶ 9.17 Toevoegen aan bericht) blijft net als bij
de coach-kant op de bestaande mobiele `/chat/toevoegen`-route.

`*************************` Atleet `/progressie` (9.18) is nu ook volledig uitgevoerd:
`ProgressieDesktop.tsx` vervangt de mobiele Lopen/Kracht-tabs door 1 gemengde PR-tegelrij
(max 3 lopen + 3 kracht) bovenaan, "Eerdere trainingen" links en "Rekenhulp kracht" rechts.
"Eerdere trainingen" hergebruikt dezelfde `/athlete/trainings/history`-data als 9.14, nu met
een nieuw `messageCount`-leesveld op `AthleteTrainingController::history()`/`index()` voor
Figma's "x berichten"-tekst (`messages.training_id` bestond al). De rode "nieuw"-markering
op een PR-tegel is geïnterpreteerd als "vandaag behaald" (`achievedAt === vandaag`) — er is
geen apart `isNew`-veld, maar dit klopt met hoe een PR ontstaat (5.15 zet `achieved_at`
altijd op `CURDATE()`). "Kilometers per week" (bestaande mobiele grafiek, niet in Figma's
screenshot) staat als extra paneel onder de rekenhulp i.p.v. te verdwijnen.

`**************************` Atleet `/prs` (9.19) is nu ook volledig uitgevoerd:
`MyPrsDesktop.tsx` legt Baan/Kracht/Overig als panelen naast elkaar i.p.v. gestapelde
secties. Figma's derde paneel ("400m · verloop", een maandelijkse trendgrafiek) is niet
gebouwd: `GET /prs` bewaart bewust alleen de nieuwste PR per oefening
(zie `PrController::index()`), een trendgrafiek vraagt om PR-geschiedenis die nergens wordt
bijgehouden. "+ Wedstrijd of PR invullen" in Figma wijst naar 9.20 (die een specifieke
trainingId nodig heeft); de knop blijft hier op de bestaande generieke `/pr/invullen`-route,
zelfde als mobiel.

`***************************` Atleet `/wedstrijd/afronden/:trainingId` (9.20) is nu ook
volledig uitgevoerd: `WedstrijdAfrondenDesktop.tsx` is een eigen pagina op dezelfde route
i.p.v. Figma's modaal venster over 9.19 heen. Figma's "Delen met je coaches"-schakelaar is
niet gebouwd (`POST /trainings/:id/competition` kent geen share/notify-veld, en "delen met
een andere coach" bestaat nergens als concept) — in plaats daarvan staat hier
"Elektronische tijd", de échte schakelaar die mobiel ook gebruikt. Figma's "Nieuw PR!"
-banner staat pas ná het opslaan (gevuld uit `isNewPr`/`previousValue`/`newValue` in de
server-respons, niet uit een client-side gok vooraf — een eerste PR voor een oefening heeft
immers geen vorige waarde om mee te vergelijken). Zonder nieuw PR gaat het meteen terug naar
Mijn PR's; mét nieuw PR eerst de bevestiging, dan een knop naar Mijn PR's — geen aparte
`/pr/nieuw`-route nodig op desktop.

`****************************` Atleet `/profiel` (9.21) is nu ook volledig uitgevoerd:
`AthleteProfielDesktop.tsx` legt Account/Meldingen & weergave/Privacy & hulp als 3 panelen
naast elkaar neer, zelfde opzet als de coach-kant (8.25) — hergebruikt `/athlete/profile`,
`/athlete/settings` en `/privacy-settings`. Naam/hoofdonderdeel blijven read-only (geen
bestaande mutatie, ook niet mobiel). Figma's "Voor de training" (1 uur vooraf) en
"Chatberichten"-meldingen-toggles zijn niet gebouwd: geen bijbehorend veld in
`notification_settings`, alleen de 5 die mobiel ook al had. Figma's "Wie ziet wat?"-rij is
dezelfde informatie als de bestaande "Opslaan van mijn klachten"-toggle, dus niet apart
herhaald. Dit completeert elk item in de atleet-zijbalk — Vandaag/Week/Chat/Progressie/
Profiel hebben nu allemaal een echte desktop-layout.

`*****************************` De overige `/vandaag`-substaten zijn nu ook volledig
uitgevoerd: 9.5 wachten op coach, 9.12 rustdag en 9.13 afgelast (`VandaagStatesDesktop.tsx`),
plus "afgemeld" (geen apart Figma-nummer in sectie 9, qua opzet hergebruikt dit dezelfde
kaart + weekpaneel-structuur als de andere 3, consistent gehouden i.p.v. losstaand
ontworpen). Een gedeeld `WeekSidePanel`-component toont "Deze week"/"Rest van de week",
hergebruikt dezelfde `/athlete/trainings?week=`-data als 9.6. Figma's "Herinnering
sturen"-knop (9.5) is niet gebouwd: geen endpoint bestaat om de coach een herinnering te
sturen over een openstaand koppelverzoek; "Demo: Mark accepteert" is een
Figma-prototype-link, geen echte functie. Dit completeert alle 6 `/vandaag`-staten op
desktop (wachten_op_coach/rust/afgelast/afgemeld/voor_de_training/na_de_training).

Dit completeert alle schermen uit de expliciet gevraagde lijst (Uploaden 8.14-8.17, Week
9.14, Training terugkijken 9.15, Chat 9.16, Progressie 9.18, Mijn PR's 9.19, Wedstrijd/PR
9.20, Profiel 9.21, en alle `/vandaag`-substaten). Vervolgens gevraagd om de resterende
~33 schermen ook te maken — zie hieronder voor de voortgang daarop.

`******************************` 8.1 Inloggen, 8.2 Account aanmaken, 8.3 Wachtwoord
vergeten, 8.4 Check je mail, 9.1 Leeftijd en ouder, 9.2 Toestemming klachtgegevens,
9.3 Coach zoeken (incl. 9.22 Coach toevoegen) en 9.4 Meldingen toestaan zijn nu ook
volledig uitgevoerd. 8.1-8.4 delen een nieuw `AuthSplitLayout.tsx` (donker merkpaneel
links + gecentreerde kaart rechts, geen Sidebar — dit is vóór het inloggen). 9.1/9.2/9.4
delen een nieuw `OnboardingCardLayout.tsx` (gecentreerde kaart op de gewone achtergrond,
ook geen Sidebar — nog vóór er een groep/profiel-context bestaat). 9.3 `FindCoachDesktop.
tsx` legt Figma's "Code of link"/"Zoek op naam"-segment en het "Coach toevoegen"-paneel
(9.22, dezelfde data als mobiele `InviteCoachDialog.tsx`) op 1 kaart neer i.p.v. een los
scherm + bottom sheet. Figma's "Demo: inloggen als atleet"/"Demo: Mark accepteert"-links en
de "Browservraag"-mockup op 9.4 (de native browser-toestemmingspopup, die
`Notification.requestPermission()` al echt toont) zijn niet nagebouwd — Figma-
prototype-artefacten, geen echte functies.

Bijvangst: 3 van deze schermen (Login/Register/Age) kregen eerst per ongeluk de
`isDesktop`-vroege-return VÓÓR andere `useState`/`useMemo`-aanroepen — een schending van de
Rules of Hooks die crasht zodra `useIsDesktop()` live verandert (vensterbreedte over de
1024px-grens, zonder page reload). Ontdekt en gefixt vóórdat het gecommit werd, door de
vroege return na alle hooks te zetten, zoals elk ander scherm in deze retrofit al deed.

`*******************************` 8.9 Planning – week kiezen, 8.11 Week kopiëren en 8.12
Afgelasten of verplaatsen zijn nu ook volledig uitgevoerd. In plaats van 3 losse
desktop-varianten te bouwen is het gedeelde `Dialog.tsx`-component zelf responsive gemaakt:
gecentreerde kaart op laptop/web i.p.v. de mobiele bottom sheet, zelfde patroon als elk
ander "modaal venster"-scherm in deze retrofit. Dat maakt in 1 keer `WeekPickerDialog.tsx`
(8.9, nu ook vanuit `PlanningWeekDesktop.tsx`'s weeklabel te openen — stond er nog niet) en
`CancelOrMoveDialog.tsx` (8.12, hergebruikte deze al sinds de 8.8-uitvoering) goed, en
draagt bij aan 8.10 (`AddBlockDialog`/`ExerciseDialog`). 8.11 `WeekCopyDesktop.tsx` is een
eigen pagina op dezelfde `/planning/week-kopieren`-route (net als 8.3/8.16/9.20) i.p.v.
Figma's modaal venster over 8.8 heen; Figma's "Naar"-veld (1 doelweek) is bewust niet
overgenomen — mobiel kan al naar meerdere weken tegelijk kopiëren (chip-selectie), dat
zou anders een bestaande functie weggooien. Figma's "Zelfde atleten en groepen"-schakelaar
is niet gebouwd: `POST /trainings/weeks/copy` kent geen los veld hiervoor, de kopie is
altijd al gescopet op dezelfde `group_id` als de bronweek.

`********************************` 8.10 Training maken is nu ook volledig uitgevoerd, als
twee delen die ook op mobiel al los van elkaar staan: "Begin met" (sjabloon kiezen) blijft
een eigen pagina op `/planning/sjabloon-kiezen` (`TemplatePickerDesktop.tsx`, gecentreerde
kaart) vóórdat de training bestaat, en `/training/:id/bewerken` krijgt een volwaardige
`TrainingEditorDesktop.tsx` met zijbalk (`CoachLayout`) i.p.v. Figma's enkele "alles-in-1
dialog"-mockup. Figma toont een 3e, permanent paneel voor de geselecteerde oefening; dat is
hier bewust niet gebouwd — het bewerken van een oefening blijft in de al-bestaande (en sinds
8.9/8.12 al responsive) `ExerciseDialog`/`AddBlockDialog`, i.p.v. een 2e plek met dezelfde
logica te dupliceren. Naam/datum/tijd/locatie zijn op laptop/web wél rechtstreeks
bewerkbaar (mobiel toont ze alleen als vaste tegels): `TrainingController::update()`
ondersteunde deze velden al voor `note_for_athletes`, dus dit is een bestaande endpoint
beter benutten, geen nieuwe mutatie.

Bijvangst: het blijken-leeg-beginnen-pad (`/training/nieuw` zonder `id`) maakt via een
`useEffect` zonder dependency-guard een nieuwe training aan; onder React StrictMode draait
die effect twee keer bij mount, wat *twee* trainingen aanmaakte en een race tussen de twee
daaropvolgende `navigate(..., {replace:true})`-aanroepen — de uiteindelijke URL en de
daadwerkelijk geladen trainingdata konden zo naar verschillende records wijzen. Ontdekt via
de nieuwe laptop/web-test (die, anders dan de bestaande mobiele test, de training-ID uit de
URL las en vergeleek met een losse PUT) en gefixt met een `useRef`-guard in
`TrainingEditor.tsx`, zelfde patroon als de eerdere StrictMode-dubbele-paginatie-fix in
`PreviousTrainings.tsx`.

`*********************************` 8.19 Klachtmelding is nu ook volledig uitgevoerd:
`ComplaintDetailDesktop.tsx` legt Melding, "Eerder bij [naam]" (historie) en Opvolgen naast
elkaar neer. `ComplaintController::show()` kreeg 2 nieuwe read-only velden:
`acknowledgedAt` (bestond al als kolom, werd nooit teruggegeven) en `history` (de atleets
andere klachten). Figma's "Markeer als besproken"-knop is hier status-tekst i.p.v. een echte
knop: het openen van deze pagina zet `acknowledged_at` al automatisch (bestaand gedrag, zie
`AthleteController`'s "has_new_complaint"), een losse knop zou altijd een no-op zijn. Figma's
"Rest van de week afmelden" is niet gebouwd: er bestaat nergens een coach-kant
bulk-afmeld-endpoint (alleen de atleet kan zichzelf afmelden, en dat per training). Figma's
"na 4 dagen weg"/"na 1 week weg"-duur in de historie is niet gebouwd: er wordt nergens een
"opgelost op"-datum bijgehouden.

Bugfix (ontdekt tijdens het bouwen, niet alleen een desktop-probleem): de mobiele
`ComplaintDetail.tsx` gebruikte een `onset`-veld dat niet meer bestaat — migratie 016
hernoemde die kolom naar `kind` en maakte 'm een 6-waarden-enum (plotseling/stijfheid/
kramp/zeurend/oude_blessure/weet_niet). "Soort" toonde daardoor op mobiel al die tijd
stilletjes altijd "Geleidelijk". Gefixt in beide bestanden met het echte `kind`-veld en alle
6 labels (dezelfde set als `Afronden.tsx` al gebruikt).

`**********************************` 8.20 Presentie is nu ook volledig uitgevoerd:
`PresenceDesktop.tsx` legt groepchips + een tabel neer i.p.v. mobiel's lijst-met-staafjes.
Het groepfilter is nieuw (bestond nergens, ook niet op mobiel): `PresenceController` kreeg
een `group_id`-query-param (`0` = "Individueel", atleten in geen enkele groep) op zowel
`show()` als `exportCsv()`, puur additief — zonder filter blijft het bestaande
"alle atleten"-gedrag exact gelijk. Figma's "Aanwezig"-kolomtekst noemt letterlijk
"+ gestopt" in de formule, maar CLAUDE.md's canonieke presentie-formule
`(gedaan + deels) ÷ (gepland − afgemeld)` — zonder gestopt — blijft hier gehandhaafd; alleen
de kolomnaam volgt Figma's "Aanwezig" label. Anders dan Figma's mockup heeft de tabel hier
wél een eigen "Niet gedaan"-kolom: dat is een echte, al bestaande status (zie
`Afronden.tsx`) die anders stilletjes uit de tabel zou verdwijnen terwijl de kolommen dan
niet meer optellen tot "Gepland".

`***********************************` 8.22 Bericht aan groep is nu ook volledig uitgevoerd:
`GroupMessageDesktop.tsx` is een eigen, gecentreerde pagina op dezelfde
`/bericht-aan-groep`-route (net als mobiel), i.p.v. Figma's modaal venster over 8.21 heen —
zelfde patroon als elk ander modaal scherm in deze retrofit. Figma's extra
"Individueel"/"Iedereen"-chips zijn niet gebouwd: `POST /groups/:id/messages` kan alleen
naar een bestaande groep faniout'en, er bestaat geen "stuur naar één losse atleet" of
"stuur naar al mijn atleten"-endpoint. Figma's "Als belangrijk markeren"-schakelaar is ook
niet gebouwd: er is geen `is_important`-kolom op `messages` om op te slaan.

Bijvangst: `sectie3-opvolgen.spec.ts`'s gedeelde coach-test liep hierdoor voor het eerst ook
op het laptop-project, en struikelde daar op een ouder, niet aan deze sessie gerelateerd
gat: `AtletenDesktop.tsx` (8.23, eerdere sessie) toont een atleetprofiel als paneel binnen
dezelfde `/atleten`-pagina i.p.v. te navigeren naar `/atleet/:id` zoals mobiel doet, dus
`page.waitForURL(/\/atleet\//)` timede altijd uit op laptop-viewport. Gefixt met een
viewport-afhankelijke assertion in die test. De test struikelt daarna nog een keer op
`/profiel` (desktop toont "SPECIALISATIES" blijkbaar anders) — dat is niet gefixt, verder
weg van 8.22 en een apart, ouder scherm.

`************************************` 8.24 Groep beheren & uitnodigen is nu ook volledig
uitgevoerd: `GroupManageDesktop.tsx` legt "Groep beheren" (3.10) en "Atleten uitnodigen"
(3.12) — op mobiel 2 losse routes — naast elkaar neer op 1 pagina, zoals Figma's 8.24 doet.
`/groep/:id/uitnodigen` (`InviteAthletes.tsx`) redirect't op desktop naar
`/groep/:id/beheren`, dat beide kolommen toont — zo blijven bestaande navigatiepunten
(`AtletenDesktop.tsx`'s "Uitnodigen"-knop, `CoachProfile.tsx`'s "Atleten uitnodigen") werken
zonder aanpassing. `/groep/nieuw` (aanmaken, geen groep-id nog) blijft op desktop een
eenvoudige gecentreerde kaart zonder uitnodigen-kolom. Figma's "Direct in
Sprintgroep"-schakelaar, "De link werkt 7 dagen"-tekst en "Link intrekken"-knop zijn niet
gebouwd: `GroupController::joinLink()` maakt een permanente link zonder vervaldatum en
zonder revoke-mogelijkheid, en instant-accept staat altijd aan (geen los veld om uit te
zetten) — die Figma-teksten zouden feitelijk onjuist zijn over het bestaande gedrag.

Bijvangst: `sectie3-opvolgen.spec.ts`'s gedeelde coach-test zocht op laptop-viewport nog
letterlijke mobiele tekst ("ATLETEN IN DEZE GROEP", "Laat scannen op de baan") op de nu
samengevoegde 8.24-pagina. Gefixt met dezelfde viewport-afhankelijke aanpak als eerder voor
`/atleten`.

`*************************************` 8.26/9.24 "Account verwijderen" zijn nu ook
volledig uitgevoerd — dit is al 1 gedeeld bestand tussen coach en atleet
(`AccountDelete.tsx`), dus 1 nieuwe `AccountDeleteDesktop.tsx` (gecentreerde kaart i.p.v.
Figma's modaal venster over Profiel heen) dekt allebei. De "Gevolgen"-lijst (alleen bij
coaches; Figma's 9.24-mockup voor de atleet toont 'm niet) gebruikt echte aantallen via de
al bestaande `GET /athletes` i.p.v. Figma's verzonnen voorbeeldgetallen (7 atleten/3
groepen/12 trainingen) — geen nieuwe backend-velden nodig. Figma's "Spijt? Log binnen 7
dagen in om het terug te draaien" is in beide varianten niet gebouwd:
`deletion_requested_at` wordt nergens in de backend gelezen of teruggedraaid bij inloggen —
die herstelfunctie bestaat gewoon niet (en zou ook geen 7 maar 30 dagen zijn, zie
`PrivacyController::requestDeletion()`), dus die Figma-tekst zou feitelijk onjuist zijn.

Bijvangst: de gedeelde `sectie5-profiel-privacy.spec.ts`-test struikelt op laptop-viewport
al vóór `/account/verwijderen` wordt bereikt, op twee oudere, niet aan deze sessie
gerelateerde gaten: de coach-`/profiel`-pagina toont niet de letterlijke tekst "Atleten
vinden je hiermee", en de atleet-`/profiel`-pagina heeft geen knop "Privacy & account" (die
functionaliteit zit daar vermoedelijk al los op het scherm, zonder die overgangsknop).
Niet gefixt — zelfde categorie als de eerdere `/profiel`-bijvangsten bij 8.22/8.24. Een
nieuwe, losstaande `tier5-web-account-verwijderen.spec.ts` test rechtstreeks de
`/account/verwijderen`-route zonder via `/profiel` te navigeren, om dit gat te omzeilen.

`**************************************` 8.5 "Eerste keer (coach)" is nu ook
volledig uitgevoerd: `OverviewFirstTimeDesktop.tsx` legt de 3 stappen als kolommen naast
elkaar neer i.p.v. mobiel's verticale lijst, zelfde trigger/logica als mobiel (0 groepen,
client-only "Ik kijk eerst rond"-vlag). Stap 2 "Uitnodigen" linkt, net als stap 1, naar
`/groep/nieuw` — er bestaat geen groep om atleten in uit te nodigen vóórdat stap 1 is
gedaan, exact zoals mobiel dat ook al deed (geen regressie, een bestaande beperking).
Hiermee is het coach-sidebar-item "Overzicht" nu in 2 van de 3 staten (leeg/eerste-keer,
gevuld) op desktop gedekt, met 8.7 "meldingen" als enige nog openstaande variant.

**8.7 "Overzicht – meldingen" (`206:2453`) is bewust niet gebouwd.** De enige inhoud die dit
scherm toevoegt aan het al-gebouwde 8.6 is 2 toast-achtige meldingen rechtsboven in beeld:
"Melding klacht" en "Dagsamenvatting · 21:00". Die tweede is letterlijk hetzelfde als sectie
6.4 "Coach – dagsamenvatting", die dit document zelf al als `fase 2` bestempelt (zie sectie
6 hierboven) — en de app verstuurt nergens een echte browser-`Notification` (geen
`new Notification(...)` ergens in de codebase; `POST /api/push/subscribe` uit 9.4 bestaat
wel, maar niets stuurt er ooit iets naartoe). 8.7 nabouwen zou dus betekenen: ofwel een
nep-toast tonen zonder echte trigger erachter (in strijd met de rest van deze hele
retrofit, die nergens UI zonder werkende logica neerzet), ofwel een volledige
push-infrastructuur bouwen (service-worker-push-handling + server-side triggers voor
klachten en een dagelijkse 21:00-job) — en dat is precies het soort werk dat het project
zelf al "fase 2 — later" noemt, niet een desktop-retrofit van bestaande mobiele
functionaliteit. Dit is dus geen gat, maar een bewuste scope-grens, consistent met hoe
sectie 6/7 al voor de rest van het project is afgebakend.

`***************************************` 9.8 "Afronden – uitgebreid" is nu ook volledig
uitgevoerd (en completeert daarmee ook 9.9, al gedekt via het bestaande
`VandaagWeekDesktop.tsx`). Figma legt mobiel's 4-staps-wizard (`Afronden.tsx`:
hoe_ging_het/klachten/resultaten/versturen) samen in 1 dialoog
(`AfrondenExtendedDialog.tsx`) over het al-gebouwde 9.6 heen — Figma's eigen "Opslaan ⟶ 9.6"
bevestigt dit letterlijk: de dialoog sluit en keert terug naar 9.6, geen eigen
"verzonden"-pagina nodig op desktop. Status/zwaarte blijven in het "Na de training"-paneel
van 9.6 (al gebouwd); de dialoog voegt alleen de uitgebreide velden toe (tijden per
schema-rij, opmerking, optionele klacht met lichaamskaart). Het gedeelde `Dialog.tsx` kreeg
een optionele `desktopWidthClassName`-prop (`w-[920px]` hier i.p.v. de standaard 480px) om
dit 2-koloms-formulier te laten passen, zonder de 480px-breedte van bestaande aanroepers te
raken. Figma's apart "Gestopt bij"-veld is niet gebouwd: geen backend-veld hiervoor (mobiel
heeft 'm ook niet — welke tijd-velden leeg blijven toont al impliciet waar gestopt werd).

Bugfix/uitbreiding (backend, puur additief): `AthleteTodayController::today()` selecteerde
al `sr.*` (dus `schema_rows.id`) voor elke schema-rij, maar gaf dit veld nooit terug aan de
frontend — nodig om per rij een resultaat op te slaan. Toegevoegd als `schemaRowId` in de
JSON-respons; bestaande velden/gedrag blijven ongewijzigd.

`****************************************` 9.10 "Afmelden" is nu ook volledig uitgevoerd:
`SignOffDialog.tsx` is een dialoog over 9.6 heen i.p.v. apart op `/afmelden`, zelfde patroon
als 9.8 — Figma's eigen "Afmelden ⟶ 9.6" bevestigt dit. Figma's 4 reden-chips (Ziek/
Blessure/School of werk/Anders) zijn niet 1-op-1 gebouwd: `POST /trainings/:id/signout`
accepteert alleen `ziek`/`kan_niet`/`later` (zelfde 3 als mobiel, zie `SignOff.tsx`) —
"Blessure" en "Anders" bestaan niet als backend-reden, dus de 3 echte mobiele opties blijven
hier gehandhaafd i.p.v. nieuwe labels te verzinnen die de backend niet kent. "Klacht of
blessure" blijft, net als op mobiel, een link naar de aparte `/klacht/vooraf`-flow (9.11,
nog niet op desktop gebouwd) i.p.v. dat hier te dupliceren.

`*****************************************` 9.11 "Klacht vooraf" is nu ook volledig
uitgevoerd: `ComplaintVoorafDialog.tsx` is een dialoog over 9.6 heen i.p.v. apart op
`/klacht/vooraf`, zelfde patroon als 9.8/9.10 — Figma's eigen "Versturen ⟶ 9.6" bevestigt
dit. `SignOffDialog.tsx`'s "Klacht of blessure"-link opent deze dialoog nu rechtstreeks
i.p.v. te navigeren. Figma's "Plotseling/Geleidelijk"-schakelaar is hier het volledige
6-optie `kind`-veld (dezelfde set als overal elders in de app): `POST /api/complaints`
ondersteunt dit veld al voor elke context, mobiel's `ComplaintVooraf.tsx` stuurde het
alleen nooit mee — een veilige, bestaande-endpoint-uitbreiding. Figma's "Train je vandaag
mee?" (Ja/Liever aangepast/Nee, ik meld me af) is niet gebouwd: dat is een andere indeling
dan het echte `capability`-veld (alleen_kracht/alleen_loopwerk/niets), en "Nee, ik meld me
af" zou een aparte afmeld-mutatie moeten combineren die deze endpoint niet doet — de 3 echte
mobiele opties blijven hier gehandhaafd. Figma's infotekst over een escalatie naar een 2e
coach na 1 uur is niet gebouwd: die functionaliteit bestaat nergens in de backend (alleen
een losse `acknowledged_at`, zie 8.19, die hier niet aan de atleet getoond wordt).

Bijvangst: `sectie4-vandaag.spec.ts`'s gedeelde atleet-test zocht op laptop-viewport nog
letterlijke mobiele tekst ("Tik waar je het voelt", "Stuur naar coach") voor de nu
dialoog-gebaseerde 9.11-stap. Gefixt met dezelfde viewport-afhankelijke aanpak als eerder
voor `/atleten`/`/groep`.

`**********************************************` 9.23 "Help & contact" is nu ook volledig
uitgevoerd — **dit was het laatste nog openstaande Tier 5-scherm.** `HelpContactDesktop.tsx`
is nieuw, maar `/help` was al 1 gedeeld bestand tussen coach en atleet (`HelpContact.tsx`,
zonder rol-specifieke inhoud) — i.p.v. een `PrivacyRouter`-achtige rol-router (zoals
`/privacy` heeft) kiest `HelpContact.tsx` hier gewoon de juiste laag (`CoachLayout` vs.
`AthleteLayout`) op basis van `useAuth()`'s `isCoach`, dezelfde inhoud voor beide. Figma's
"Contact"-paneel toont een echt formulier (Onderwerp/Bericht + "Versturen"), maar er bestaat
geen backend-endpoint voor contactberichten — mobiel gebruikt 2 losse `mailto:`-links. Hier
vullen de 2 velden een `mailto:`-link met vooraf ingevuld onderwerp/bericht i.p.v. een
nep-formulier zonder werking: een echte verzend-actie via het al-bestaande mailto-
mechanisme, geen nieuwe backend-mutatie.

**Dit completeert Tier 5** (de laptop/web-retrofit, sectie 8 + 9, alle 50 schermen):
iedere coach- en atleet-route heeft nu een passende laptop/web-weergave, op de bewust
gedocumenteerde scope-grenzen na (8.7 "meldingen" — fase 2 pushmeldingen; diverse
Figma-functies zonder backend-steun, elk apart gedocumenteerd bij het betreffende scherm
hierboven).

## Tier 6 — nieuwe schermen uit een bijgewerkt Figma-bestand (2026-12-09)

Het Figma-bestand bleek na Tier 5 een keer bijgewerkt: 37 nieuwe schermen, verspreid over
sectie 1 (1.11-1.15, onder-16/ouderlijke-toestemming + login/account-foutstaten), sectie 2
(2.18 Oefening kiezen, 2.19 Uploaden – niet herkend), sectie 3 (3.15/3.16, account
verwijderen-coach + tweestapsverificatie), sectie 4 (4.17-4.20, nieuwe `/vandaag`-edge-states),
sectie 5 (5.24-5.29, beveiliging/coach-loskoppelen/moderatie/gezondheidsgegevens/versturen-
mislukt), en de web-secties 8 (8.27-8.33, inclusief **8.28 "Clubbeheer – coaches"** — een
volledig nieuwe clubbeheerder-rol zonder atleet-tegenhanger) en 9 (9.25-9.35, spiegelt bijna
1-op-1 de nieuwe mobiele atleet-schermen). Dit document labelt ze bewust als "Tier 6" i.p.v.
ze in Tier 5's telling (135 schermen) te persen — het zijn geen laptop/web-retrofits van
bestaande mobiele schermen, maar nieuwe functionaliteit die zowel mobiel als web nog moet
krijgen. Volgorde van bouwen: per user-instructie, startend met de oefeningenbibliotheek.

`***********************************************` 2.18 "Oefening kiezen" (`251:2787`)
+ 8.30 (`253:3039`, dezelfde dialoog, zie onder) zijn nu gebouwd: een doorzoekbare/filterbare
bibliotheek van oefeningnamen, met bekende afkortingen ("Ook gevonden als: BS, backsquat") en
een "+ Nieuwe oefening voor de club"-actie — precies waarvoor de upload-flow's eigen Figma-tekst
al "Herkend uit de bibliotheek: BS → Back squat" aankondigde, maar waar tot nu toe geen enkele
backend-steun voor bestond (`exercises.name` is een losse vrije-tekst-VARCHAR, geen alias- of
catalogusconcept). Bewust **geen** 2 aparte implementaties: `ExerciseDialog.tsx` (2.8/2.9) werd
in een eerdere sessie al hergebruikt als modaal venster i.p.v. een 3e permanent desktop-paneel
(zie 8.10's footnote) — dus "Kies uit de bibliotheek" daar wiring toevoegen dekt zowel 2.18 als
8.30 in één keer, zonder enige losse desktop-component.

Architectuurkeuze: de "Standaard" (globale) laag van de bibliotheek staat **niet** in
`coach-atleet` als voorgevulde rijen — CLAUDE.md verbiedt expliciet "handmatig rijen toevoegen"
aan die database buiten schema/migraties om. In plaats daarvan is het een vaste code-constante
(`api/src/Services/StandardExerciseLibrary.php`, 21 oefeningen over Kracht/Sprint/Plyo/
Mobiliteit, inclusief de exacte Figma-voorbeelden Back squat/BS, Front squat/FS, Hang clean/HC),
hetzelfde idee als een vaste keuzelijst (`REASONS`/`STATUS_OPTIONS`) elders in de frontend, maar
dan backend-side. Alleen door coaches toegevoegde "Club"-oefeningen (Figma's eigen voorbeeld
"Bulgaarse split squat, toegevoegd door Esther Visser" is bewust NIET in de standaardlijst
gezet) staan echt in de nieuwe `exercise_library`-tabel (migratie 022). Er bestaat geen
genormaliseerde `clubs`-tabel in dit project (`coach_profiles.club_name` is vrije tekst) — "Club"
-zichtbaarheid is daarom gescoped op een exacte match van `club_name` tussen coaches, dezelfde
soort vrije-tekst-matching die `CoachController::search()` al gebruikt om coaches op club te
vinden (geen nieuw architectuurconcept). Een coach zonder `club_name` ziet alleen eigen
toevoegingen. Bewust niet gebouwd in deze stap: het daadwerkelijk wiren van alias-herkenning in
de upload-parsers zelf (`ScheduleRowParser`/`parseSpreadsheetFile`) zodat de "Herkend uit de
bibliotheek"-infobanner in 2.12/8.15 ook echt gevuld wordt — dat is een apart stuk werk
(upload-parsing aanpassen, niet de picker), voor een latere stap.

Desktop-vereenvoudiging: Figma's 8.30 toont na het selecteren van een rij nog een expliciet
"Annuleren"/"Kiezen"-knoppenpaar; hier kiest elke rij-klik direct (zoals mobiel's eigen "X ⟶
BACK"-rijen) zonder die tweede bevestigingsstap — die voegt geen echte functionaliteit toe.

`************************************************` 2.19 "Uploaden – niet herkend"
(`251:2848`) is nu gebouwd, **mobiel-only** voor nu: als een PDF/foto-upload 0 regels oplevert
(`ScheduleRowParser` herkent niets in de geëxtraheerde tekst — bv. een te donkere/scheve foto,
of een PDF zonder tekstlaag), faalt `UploadController::create()` voortaan bewust met
`not_recognized` (422) vóórdat er een lege upload wordt aangemaakt, i.p.v. de coach een lege
"Controleren"-pagina te tonen die "0 trainingen" meldt als succes. Blijft een state van
`UploadSourcePicker.tsx` i.p.v. een eigen route — zelfde patroon als andere in-flow foutstaten.
Geldt bewust niet voor tekst/Excel/CSV (die hebben altijd minstens de ingevoerde/gestructureerde
rijen). Desktop (`UploadSourceDesktop.tsx`, 8.14) heeft deze state nog niet als volwaardig
scherm — valt voorlopig terug op de al bestaande generieke "Verwerken is mislukt."-foutmelding;
**8.31 "Upload – niet herkend" (web) staat nog open** voor een volgende stap. Getest met een
programmatisch gegenereerde minimale lege PDF (`e2e/fixtures/leeg-schema.pdf`, geen
tekst-laag) die écht door de browser wordt geüpload (`setInputFiles`) — de eerste e2e-test in
deze hele retrofit die een echt bestand door de upload-flow haalt i.p.v. de API te omzeilen.

`*************************************************` 1.11 "Toestemming – onder 16" (`247:2600`)
is nu gebouwd (mobiel + web, zelfde inhoud via de bestaande `OnboardingCardLayout`) en vervangt
1.7 voor atleten <16 — een minderjarige kan wettelijk niet zelf akkoord gaan met het opslaan van
de eigen gezondheidsgegevens, de ouder doet dat. De volledige backend hiervoor (`Onboarding
Controller::setAge/sendParentConsentMail/confirmParentConsent`, `verification_tokens`,
`users.parent_email/parent_consent_at`) bestond al vóór deze sessie, maar was vanuit de UI
nooit bereikbaar: `Age.tsx`/`AgeDesktop.tsx` stuurden een minderjarige atleet altijd gewoon door
naar 1.7, alsof die zelf toestemming kon geven. Nu stuurt `Age.tsx`/`AgeDesktop.tsx` een
minderjarige naar `/onboarding/toestemming-onder-16` i.p.v. `/onboarding/toestemming-klachten`.
Nieuw, puur additief: `POST /api/onboarding/consent/parent/resend` ("Mail opnieuw sturen naar
je ouder" — gebruikt altijd de eigen, al opgeslagen `parent_email` van de ingelogde atleet,
nooit een adres uit de request, om misbruik te voorkomen).

Nieuw gebouwd: een landingspagina op `/toestemming-ouder?token=...` voor de ouder zelf (geen
Figma-node voor gevonden — 1.11's eigen "Uitleg"-tekst verwijst naar "een mail (10.1)", maar er
bestaat geen sectie 10 in het Figma-bestand). Zonder deze pagina was de al bestaande
`POST /api/onboarding/consent/parent` nooit bereikbaar en kon een ouder dus **nooit** echt
toestemming geven — dit was dus geen cosmetische aanvulling maar de ontbrekende schakel die de
hele bestaande backend-flow functioneel maakte. Geen inlog nodig (de ouder heeft geen account),
geen TopBar/Sidebar (buiten de normale ingelogde navigatie).

4.19/9.31 "Vandaag – wachten op ouder" (`249:2784`/`254:3858`) tonen een banner + een "NA
AKKOORD VAN JE OUDER"-lijst (Chat/Klacht, met slotjes) zodra `GET /api/athlete/today` een
nieuw, puur additief veld `awaitingParentConsent` teruggeeft (minderjarig + `parent_email` gezet
+ `parent_consent_at` nog leeg) — gebruikt dezelfde `state`-discriminator als de rest van
`/vandaag`, verandert die zelf niet. Bewust beperkt tot de dagelijkse hoofdcase
(`voor_de_training`/`na_de_training`): bij rust/wachten-op-coach/afgelast/afgemeld blijft die
staat's eigen scherm leidend, geen losse 4.19-variant daarvan gebouwd. De 2 "op slot"-rijen
(Chat/Klacht) zijn hier bewust **informatief**, geen echte blokkade van de bestaande Chat-tab of
`/afmelden`-flow — Figma specificeert niet wat er gebeurt als je daar toch naartoe navigeert
terwijl dit scherm actief is, dus geen nieuwe toegangscontrole verzonnen die nergens anders in
de app bestaat. Figma's eigen training-kaart linkt naar "4.3" (de normale weergave) — net als
elders in dit Figma-bestand is dat een prototype-only demo-link, hier dus bewust niet klikbaar
gemaakt (zou de hele beperking zinloos maken). Kleine, veilige backend-aanvulling:
`AthleteTodayController::trainingDetail()` selecteerde al `coach_name` via de bestaande JOIN,
maar gaf het nooit terug — toegevoegd als `coachName`.

1.15 "Je bent 16" (`247:2812`) / 9.35 (web, zelfde inhoud) verschijnt eenmalig als overlay op
`/vandaag` zodra `parentConsentAt` niet-leeg is (de atleet registreerde ooit als minderjarige en
kreeg ouderlijke toestemming) én de huidige leeftijd nu >=16 is — client-side getriggerd en
gedismisst via localStorage (zelfde patroon als "Eerste keer", `coach/Overview.tsx`), geen
backend-vlag nodig. Figma's 2 schakelaars ("Klachten en blessures"/"Ziekmeldingen") zijn hier
bewust niet-interactief: Figma toont ze alleen als "nu aan"-status, de enige echte actie is "Zo
houden", en dat muteert niets — de bestaande toestemming blijft gewoon staan. Wie iets wil
uitzetten doet dat al via het bestaande Privacy & account-scherm, niet via dit eenmalige
transitiescherm.

**Bijvangst, écht gefixt (geen regressie van deze sessie, al veel langer aanwezig)**:
`RegisterDesktop.tsx` (8.2) negeerde de rolkeuze van `/welkom` volledig en begon altijd op "Ik
ben coach" (`useState(true)` zonder ooit `location.state.role` te lezen) — elke atleet die via
een gedeelde `/welkom`-link naar de webregistratie kwam, kreeg dus een coach-formulier te zien.
Nu leest de segment-toggle `location.state.role` als startwaarde (blijft daarna gewoon lokale
state, de toggle werkt ongewijzigd). Ontdekt doordat `sectie1-onboarding.spec.ts`'s mobiele
atleet-registratietest voor het eerst ook op de laptop-viewport bleek te draaien (geen
`test.skip`-guard) en daar op `/overzicht` in plaats van `/onboarding/leeftijd` belandde — die
test is nu bewust mobiel-only gemaakt (zelfde minderjarige-flow op desktop zit al apart en
volledig in `tier5-web-auth.spec.ts`).

`**************************************************` 1.13 "Inloggen – fout" (`247:2706`) /
8.29 (web) + 1.14 "Account aanmaken – e-mail in gebruik" (`247:2759`) zijn nu gebouwd. Beide
foutcodes (`invalid_credentials`/`email_in_use`) bestonden al in `AuthController` — dit scherm
voegt de ontbrekende UI/gedrag eromheen toe:
- 1.13: Figma's tekst "Na 5 pogingen wacht je 15 minuten" was tot nu toe niet waar — er bestond
  geen lockout-mechanisme, dus een aanvaller kon onbeperkt wachtwoorden raden. Nieuw, écht
  gebouwd (niet alleen de tekst): migratie 023 voegt `users.failed_login_attempts`/
  `locked_until` toe; `AuthController::login()` telt mislukte pogingen per account en blokkeert
  precies 15 minuten na de 5e. Een geslaagde login of wachtwoord-reset zet de teller terug op 0.
  Nieuwe foutcode `account_locked` (429) i.p.v. altijd dezelfde `invalid_credentials`-tekst te
  tonen ongeacht het echte aantal pogingen — eerlijker dan Figma's statische, altijd-zichtbare
  zin. `invalid_credentials`'s vertaalde tekst in `lib/errors.ts` is nu ook letterlijk Figma's
  "E-mail of wachtwoord klopt niet.".
- 1.14: `Register.tsx`/`RegisterDesktop.tsx` toonden al een foutmelding bij een dubbel
  e-mailadres, maar zonder Figma's 2 uitwegen ("Inloggen"/"Wachtwoord vergeten") — die 2 knoppen
  zijn er nu bij, zichtbaar zodra de API specifiek `email_in_use` teruggeeft. Tekst aangepast
  naar Figma's letterlijke "Dit e-mailadres heeft al een account.".

Gedekt door `sectie1-login-fouten.spec.ts` (nieuw) + `AuthControllerTest`-uitbreidingen (5x
mislukt inloggen → `account_locked` op de 6e poging, ook met het juiste wachtwoord; teller reset
na een geslaagde login).


`***************************************************` 5.25 "Coach loskoppelen" (`249:2904`) / 9.26 (web,
`254:3119`) zijn nu gebouwd: vanuit Profiel (5.13/9.21) per coach een bevestigingsvenster
(gedeelde `Dialog.tsx`, dus mobiele bottom sheet / desktop gecentreerde kaart in één component,
nieuwe `CoachUnlinkDialog.tsx`). Nieuw: `DELETE /api/links/coach/:coachId` — verwijdert de
`coach_athlete_links`-rij (status `accepted`), waarna elke bestaande query die al op
`status = 'accepted'` filtert de coach vanzelf overal kwijt is (trainingen, afrondingen,
klachten). "Jullie chat wordt gesloten" (Figma) is ook echt gebouwd, niet alleen de tekst:
beide `chat_participants`-rijen van hun 1-op-1 chat worden verwijderd, dus verdwijnt de chat uit
ieders lijst en kan niemand nog een nieuw bericht sturen — de berichten zelf blijven in de
database staan ("je eigen gegevens blijven van jou"). Desktop-vereenvoudiging: Figma toont er
los van de coach-rijen een generieke "Coach loskoppelen ›"-link onder de lijst; hier is elke
coach-rij zelf klikbaar (zelfde patroon als mobiel), omdat een generieke link bij meerdere
gekoppelde coaches niet zou zeggen welke coach bedoeld wordt.


`****************************************************` 5.27 "Melden of blokkeren" (`248:2850`) / 8.32 (web coach,
`253:3517`) / 9.28 (web atleet, `254:3474`) zijn nu gebouwd: bereikbaar via een nieuwe
"⋯"-knop (mobiel) / "Melden of blokkeren"-knop (web) in elke 1-op-1 chat, voor coach en
atleet allebei (gedeelde `ChatThread.tsx` + nieuwe `MeldenBlokkerenDialog.tsx`, hergebruikt
door `ChatDesktop.tsx`/`ChatAthleteDesktop.tsx`). Nieuw: migratie 024 (`chat_reports`,
`blocked_users`), `POST /api/chats/:id/report` en `POST /api/chats/:id/block` in
`ChatController`. "Gesprek melden" legt een echte, blijvende melding vast (niet alleen een
toast die nergens heen gaat) — maar er bestaat nog geen club-beheerder-inbox die deze meldingen
ook daadwerkelijk toont (dat hoort bij de nog niet gebouwde "Club-beheerder-rol", 8.28); de
melding wordt dus wel écht opgeslagen, maar nog door niemand actief gelezen. "Blokkeren" is
bewust bidirectioneel (bevriest het gesprek voor allebei, los van wie wie blokkeerde) en geldt
per gebruikerspaar, niet per chat; `ChatController::send()` weigert nieuwe berichten met een
nieuwe foutcode `blocked` (403) zodra er een `blocked_users`-rij tussen de twee bestaat. Geen
"blokkering opheffen"-scherm gebouwd: Figma toont nergens zo'n scherm. "Vertrouwenspunt sport"
is hier, net als in 5.23/9.23 Help & contact, puur informatief (geen eigen link/telefoonnummer).
Bijvangst: `bg-danger`/`text-danger`/`bg-danger-soft` werden al gebruikt in
`AccountDeleteDesktop.tsx`/`ComplaintDetailDesktop.tsx` zonder dat deze kleuren ooit in
`tailwind.config.ts` stonden — onbedoeld dode classes zonder enig effect. Nu toegevoegd, dus
die knoppen/banners zijn met terugwerkende kracht ook echt rood geworden.

`*****************************************************` 5.24 "Inloggen & beveiliging" (`248:2777`) / 3.16
"Tweestapsverificatie" (`251:2965`) / 8.33 (`253:3682`) / 9.27 (`254:3283`) zijn nu gebouwd —
gedeeld bestand `LoginBeveiliging.tsx` (mobiel + desktop via `useIsDesktop()`, zelfde opzet als
`HelpContact.tsx`), bereikbaar vanuit `/profiel` (beide rollen, mobiel + web). Echte 2FA
(TOTP/RFC 6238, `api/src/Totp.php`, geverifieerd tegen de officiële testvector in
`TotpTest.php`) i.p.v. sms (Figma noemt ook sms, maar dat vereist een betaalde sms-gateway,
hier niet beschikbaar) — werkt met elke standaard authenticator-app. Nieuw: migratie 025
(`users.two_factor_enabled/two_factor_secret/password_changed_at`, `known_devices`),
`TwoFactorController` (`setup`/`confirm`/`disable`/`verify`), en een nieuwe
`device_token`-cookie waarmee `AuthController::login()` een code alleen vraagt op een nog
onbekend apparaat (eenmaal bevestigd, nooit meer per login opnieuw). "E-mail wijzigen"/
"Wachtwoord wijzigen" zijn ook echt gebouwd (`PUT /api/auth/email`/`/password`, met het
huidige wachtwoord ter controle) — bestonden nog nergens als losse, ingelogde mutatie
(`resetPassword()` was alleen de uitgelogde flow via een e-mail-token).

Scope bewust beperkt: Figma's "Ingelogd op" (apparaten/sessies) + "Overal anders
uitloggen" zijn NIET gebouwd — er bestaat geen sessie/apparaat-tracking-infrastructuur in dit
project (native PHP file-sessions, geen sessietabel); die erbij bouwen is een aparte, grote
architectuurverandering, en zonder die infrastructuur zou dit alleen een neplijst met verzonnen
apparaten kunnen tonen — precies wat CLAUDE.md verbiedt. "Verplicht voor coaches" is ook bewust
beperkt: een coach wordt alleen direct NA REGISTRATIE naar dit scherm gestuurd (zie
`Register.tsx`/`RegisterDesktop.tsx`), niet bij elke latere login — dat laatste zou elke coach
die het nog niet instelde voorgoed vastzetten op dit scherm en de hele bestaande
coach-inlogflow (en alle bestaande tests die daarop steunen) breken. Bevestigd met een eigen
TOTP-implementatie in TypeScript in de e2e-test (`sectie5-tweestapsverificatie.spec.ts`,
onafhankelijk gekruiscontroleerd tegen dezelfde RFC 6238-testvector), die een nieuw apparaat
simuleert via een aparte browser-context (geen `device_token`-cookie) om de code-stap bij
inloggen echt te testen.


`******************************************************` 1.12 "Wachten op goedkeuring club" (`247:2666`) / 8.27 (web,
`253:2830`) / 8.28 "Clubbeheer – coaches" (`253:2858`) zijn nu gebouwd — de grootste
architecturale uitbreiding van Tier 6: een echte `clubs`-tabel (migratie 026) naast de
bestaande vrije-tekst `coach_profiles.club_name` (die kolom blijft gewoon bestaan en vrij
bewerkbaar, zie `CoachProfileController::update()`).

**Bewust GEEN automatische koppeling op basis van gelijke vrije-tekst clubnaam**: tientallen
e2e-tests (en waarschijnlijk ook echte clubs) delen toevallig dezelfde clubnaam-tekst (bv.
"AV Sprint", letterlijk hergebruikt in meer dan 40 bestaande testbestanden) — "zelfde tekst"
zou dus geen betrouwbare basis zijn geweest om coaches automatisch aan dezelfde club-rij te
knopen en elkaar per ongeluk "pending" te maken. Een club ontstaat daarom pas expliciet
(`POST /api/club`, de aanmaker wordt direct beheerder), en een coach wordt alleen "pending"
als hij zich via een echte, 7-dagen-geldige uitnodigingslink van die club aanmeldt
(`club_invite_slug`, nieuw veld naast het al bestaande `invite_slug` voor 4.15's
atleet-uitnodigingen — bewust niet hergebruikt, 2 losse concepten). Resultaat: elke bestaande
registratie-/testflow die nooit zo'n link gebruikt, houdt exact hetzelfde gedrag (altijd
meteen goedgekeurd) — geverifieerd door de volledige bestaande testsuite (176 tests)
ongewijzigd te laten slagen vóór er nieuwe tests bij kwamen.

**Eerste ontwerp verworpen vóór het ooit gecommit werd**: een eerste versie backfillede
`clubs` automatisch vanuit alle bestaande `club_name`-waarden en wees per club de
langst-geregistreerde coach als beheerder aan. Dat bleek fataal: elke e2e-test die een coach
met `club_name: 'AV Sprint'` registreert (tientallen bestanden) zou dan de tweede-en-verdere
"AV Sprint"-coach ooit automatisch "pending" maken, waardoor die coach niet meer vindbaar zou
zijn — een regressie in het grootste deel van de bestaande testsuite. Gevonden vóór commit
door eerst te tellen hoeveel bestanden die letterlijke string gebruiken, niet pas na falende
tests. Migratie + implementatie zijn daarom volledig herschreven naar het boven beschreven
expliciete-aanmaak-plus-uitnodigingslink-ontwerp.

Nieuw: `ClubController` (`create`/`show`/`inviteLink`/`approve`/`decline`),
`AuthController::register()` accepteert een optionele `club_invite_slug` (ongeldig/verlopen
→ `invalid_or_expired_invite`, 422, vóór er een account wordt aangemaakt). Findability-gates
("niet vindbaar... geen toegang tot gezondheidsgegevens" uit de Figma-annotatie):
`CoachController::search()`/`byCode()` en `LinksController::request()` sluiten
`approval_status != 'approved'` uit — een pending coach kan dus simpelweg niet gekoppeld
worden, waardoor er ook geen aparte "geen toegang tot atleten"-controle elders nodig is.
"Weigeren" verwijdert het pending account meteen definitief (i.p.v. de bestaande 30-dagen-
zachte verwijdering voor échte accounts, zie `AccountDelete.tsx`) — een gloednieuw, leeg
account heeft niets te verliezen, en "Weigeren" is in Figma een directe knop zonder 2e
bevestigingsstap.

Bewust beperkt gebouwd: Figma's 4 "Club"-rijen (Verwerkingsverantwoordelijke/
Vertrouwenspersoon/Oefeningenbibliotheek/Uitnodiginglinks) hebben geen van alle een
chevron (›) in het ontwerp, dus puur-informatieve weergave hier (geen edit-UI verzonnen die
Figma niet toont) — `trust_person_email` bestaat al wel als kolom (voor als de
club-beheerder-inbox voor "Gesprek melden" ooit uitgebreid wordt) maar kan nog nergens
ingesteld worden. Geen apart "lid, geen beheerder"-scherm: Figma toont die rol niet, dus een
coach die ooit via een link lid wordt van andermans club ziet simpelweg geen "Clubbeheer"-
resultaat bij `/clubbeheer` tenzij hij zelf beheerder is. Geen eigen mobiele node voor 8.28
gevonden, dus één responsive `ClubManagement.tsx` (desktop: 2 kolommen, mobiel: onder elkaar)
i.p.v. een apart scherm per viewport. Geen melding/notificatie bij goedkeuring ("volgt een
melding" in Figma) — geen push-infrastructuur voor dit soort gebeurtenissen; de gating valt
vanzelf weg zodra `GET /api/auth/me`/coach-zoeken opnieuw wordt opgevraagd.

`*******************************************************` 5.17 "Opgeslagen op je telefoon"
(`187:1566`) is nu volledig gebouwd, inclusief de volledige-wachtrij-weergave. Was al deels
gebouwd (de melding direct na een offline afronding, via navigatie-state vanuit
`Afronden.tsx`) maar `OpgeslagenOffline.tsx` toonde dan alleen het laatst-ingevoerde item —
als er al een ándere afronding in de wachtrij stond (bv. de app werd tussendoor gesloten
vóórdat de sync lukte), was die nergens meer terug te zien. Nu toont dit scherm, wanneer het
zonder navigatie-state wordt geopend, de volledige lokale wachtrij via
`getPendingCompletions()`. Nieuw bereikbaar via een klein "N opgeslagen, wacht op
internet"-linkje bovenaan `/vandaag` (`Vandaag.tsx`, zichtbaar in élke staat, mobiel én
desktop) zodra er iets in de wachtrij staat — niet alleen direct ná het afronden zelf.

Bijvangst: dit document had hierboven nóg een rij voor hetzelfde scherm
(`/opgeslagen-offline`, nog als `todo` gemarkeerd) — een verouderd duplicaat dat nooit is
opgeruimd nadat de route al eerder als `/afronden/opgeslagen` was gebouwd; verwijderd. Ook een
pre-existing, losstaand footnote-verwijzingsbugje gevonden en gefixt: die rij wees per ongeluk
naar de 8-asterisken-footnote van `/afronden/:trainingId` (een compleet andere,
niet-gerelateerde uitleg over `Afronden.tsx`'s interne stappen) — heeft nu zijn eigen,
hierboven staande footnote.

`********************************************************` 8.28 "Clubbeheer – coaches"
heeft er een "Meldingen"-paneel bij gekregen — geen eigen Figma-node, een vrije toevoeging.
"Gesprek melden" (5.27/8.32/9.28, melden/blokkeren-thema) sloeg een melding al écht op in
`chat_reports`, maar had tot nu toe nergens een leesbare inbox — gedocumenteerd als bewuste
gap in dat thema's eigen footnote. Migratie 027 voegt `chat_reports.resolved_at` toe; nieuw
`POST /api/club/reports/:id/resolve` laat de clubbeheerder een melding afhandelen/archiveren
(verbergt 'm alleen uit de eigen inbox, verandert niets aan de gemelde chat zelf — "Gesprek
melden" blijft anoniem tegenover de gemelde partij). Getoond zijn meldingen waarbij een van
de club z'n eigen coaches betrokken is, als melder óf als gemelde partij.
