# Figma-notities sectie 4 (Atleet – vóór de training)

Bron: Figma file `ufuEqDdbolQruZKhxWAUPf`. 4.1 (Coach zoeken) en 4.15 (Coach uitnodigen) al gebouwd in sectie 1 — niet opnieuw opgenomen hier.

## 4.2 Vandaag – wachten op coach (node 159:1496)
TopBar (geen terug): subtitel "Welkom, {voornaam}" bv. "Welkom, Sanne", titel "Vandaag" (26px Space Grotesk).
- Kaart "Wachten": icon/clock + "Wacht op {coachnaam}" bold 16px + Tag "Verstuurd" (rechts). Subtekst: "Zodra hij je verzoek accepteert, staat je schema hier. Je krijgt een melding." (hij/zij zou afhankelijk moeten zijn van coach, maar Figma-copy is hardcoded "hij" — in code neutraal/dynamisch maken of letterlijk overnemen, judgment call)
- Sectie "ALVAST HANDIG" (kaart, 2 rijen met chevron):
  - "Vul je PR's in" / "Dan rekent de app je tijden en gewichten uit" → 4.12
  - "Meldingen aanzetten" / "Zo mis je geen nieuw schema" → (browser/PWA notification permission prompt, vergelijkbaar met onboarding NotificationsPrompt)
- Link: "Verzoek intrekken of andere coach kiezen" → 4.1 Coach zoeken (intrekken = coach_athlete_links/invite status naar cancelled zetten)
- "Demo: Mark accepteert →" → 4.3 (dit is een DEMO-only knop in Figma, puur voor presentatiedoeleinden; NIET bouwen als echte functionaliteit — de echte transitie van 4.2→4.3 gebeurt zodra de coach het koppelverzoek accepteert, zie sectie 1/3 LinkRequests)
- TabBarAtleet onderaan, "Vandaag" actief.
- State-trigger: dit scherm toont wanneer de ingelogde atleet een pending/verzonden coach-koppelverzoek heeft en nog geen geaccepteerde coach.

## 4.3 Vandaag – vóór de training (node 13:560)
Donkere Kop-sectie (ink achtergrond, bg/ink-2 chips), NIET de standaard lichte TopBar:
- Rij: "Vandaag · {dag kort} {datum}" bv. "Vandaag · di 2 dec" + rechts een Pill in accent-kleur met countdown, bv. "Over 6 uur" (bij >0 uur tot start)
- Titel (Space Grotesk 26px, lichte tekst): trainingstitel bv. "Tempo 300m + kracht"
- Meta-rij, 3 gelijke kolommen (ink-2 chips): "Start" {tijd}, "Klaar ±" {geschatte eindtijd}, "Locatie" {locatie}
- Content (licht):
  - Als er een eerdere training nog niet is afgerond: warn-gestylde banner (warn-soft bg, warn-line border, icon/bell): "{dag} {datum} · nog niet ingevuld" + "{titel} · tik om snel af te ronden" + chevron → 5.7 Nog invullen. (bv. "Za 29 nov · nog niet ingevuld" / "Wedstrijd 400m · tik om snel af te ronden")
  - Per blok (Warming-up, Tempo, Kracht, …) een kaart: icoon (kleur afhankelijk van bloktype: flame=warming-up groen-soft, track=tempo accent-soft, dumbbell=kracht subtle-grijs) + blok-titel + "{starttijd} · {korte omschrijving}"
  - Blokken met oefeningen (Tempo, Kracht) tonen de SchemaRow-tabel eronder: kolommen Oefening / Volume / Doel / Rust (zelfde component/kop-labels als coach-kant SchemaRow, bevestigt hergebruik van die component)
  - Kracht-blok heeft extra: groene info-balk "Omgerekend met jouw PR: {oefening} 1RM {gewicht}" wanneer intensiteit % van 1RM is omgerekend naar een absoluut gewicht op basis van atleet-PR (bevestigt: percentage-berekening gebeurt op de FRONTEND of backend t.b.v. weergave, uitgaande van PR-waarde van de atleet)
  - "Demo: bekijk na de training →" → 4.4 (WEER een demo-only knop, niet bouwen als echte feature — transitie 4.3→4.4 gebeurt automatisch na de geplande eindtijd, of handmatig via "Training afronden")
- Actie onderaan: "Afmelden of klacht melden" (outline, full-width) → leidt naar een keuze tussen 4.9 Afmelden en 4.10 Klacht vooraf (waarschijnlijk een action-sheet/bottom-sheet keuzemenu, niet in losse Figma-node gevangen — judgment call: bouw een simpele keuze-sheet met 2 opties)
- TabBarAtleet, "Vandaag" actief.

## 4.4 Vandaag – na de training (node 156:1236)
Zelfde donkere Kop-structuur als 4.3, maar countdown-pill toont nu "Afgelopen" i.p.v. "Over X uur".
- Grote donkere CTA-kaart (ink bg, rounded 16px, volledige breedte, klikbaar): "Training klaar?" (Space Grotesk 20px wit) + "Ging alles volgens schema? Dan ben je in 2 tikken klaar." → 5.1 Afronden – snel
- "SCHEMA VAN VANDAAG" kaart: read-only samenvatting van de blokken (naam + korte beschrijving, bv. "Tempo" / "4× 300m · 42–43 s · rust 5:00"), GEEN losse oefeningsregels meer zoals in 4.3 — compacter overzicht nu de training voorbij is.
- Actie onderaan: "Training afronden" (primary, accent, full-width) → ook naar 5.1 (zelfde bestemming als de donkere kaart, twee ingangen naar dezelfde flow)
- TabBarAtleet, "Vandaag" actief.
- State-trigger: toont na de geplande/geschatte eindtijd van de training, totdat de atleet heeft afgerond (completion aangemaakt). Na afronden gaat de state waarschijnlijk naar een "afgerond"-variant van Vandaag (niet als losse Figma-screen aanwezig — toon dan waarschijnlijk 4.5-achtige rustdag-stijl met een samenvatting-kaart i.p.v. CTA, judgment call bij bouwen).

## 4.5 Vandaag – rustdag (node 159:1447)
TopBar (geen terug): subtitel "{dag kort} {datum}" bv. "Ma 1 dec", titel "Vandaag".
- Grote kaart (subtle bg, rounded 16px, gecentreerd): icon/moon + "Rustdag" (22px) + "Geen training vandaag. Herstel hoort ook bij trainen."
- "VOLGENDE TRAINING" label + kaart met 1 regel: datumblok (dag-afk + daggetal) + titel + "{tijd} · {locatie} · {notitie}" bv. "17:30 · Baan · spikes + startblok mee" + chevron → 4.3
- TabBarAtleet, "Vandaag" actief.
- State: toont wanneer vandaag geen training gepland staat maar er wel een eerstvolgende training in de toekomst is.

## 4.6 Week (node 13:701)
TopBar (geen terug): subtitel "{startdag}–{einddag} {maand} · coach {coachnaam}" bv. "1–7 december · coach Mark Koster", titel "Week {weeknummer}" bv. "Week 49".
- Donkere "Weekstand"-kaart: "Deze week" (klein) + "{x} van {y} gedaan" (17px bold) + rechts een ring/donut (accent-kleur rand, 44px) met percentage in het midden bv. "0%" (presentie-formule: (gedaan+deels)/(gepland-afgemeld), al vastgesteld eerder in project)
- "Dagen"-kaart: 7 rijen (ma t/m zo), elke rij: dag-afk + daggetal, dan OF "Rust" (grijze tekst, geen training) OF titel+subtekst (tijd · locatie/context) + status-Tag rechts:
  - Tag "Vandaag" (accent-soft) als het de huidige dag is — rij heeft dan ook een accent-soft achtergrond-highlight
  - Tag "Gepland" (neutral/subtle) voor toekomstige trainingen
  - Tag "Wedstrijd" (neutral/subtle) voor wedstrijd-dagen
  - Rij-tap → 4.3 (als het vandaag is) anders waarschijnlijk een vergelijkbare detail/read-only trainingsweergave (geen aparte node gevonden voor "toekomstige dag bekijken" — judgment call: hergebruik 4.3-layout maar zonder "Afmelden/klacht"-actie en zonder countdown-pill voor niet-vandaag dagen, OF eenvoudiger: alleen vandaag is klikbaar)
- Footer-rij: "‹ Eerdere trainingen" (→ 4.7) links, "Week {volgend nummer} ›" rechts (week-navigatie, waarschijnlijk ook terug mogelijk al niet getoond in deze mock)
- TabBarAtleet, "Week" actief.
- Komt overeen met coach-kant WeekPlanning, maar dan read-only vanuit atleet-perspectief or eigen groep.

## 4.7 Eerdere trainingen (node 144:963)
TopBar met terug, titel "Eerdere trainingen", subtitel "{atleetnaam} · alles wat je deed" bv. "Sanne de Vries · alles wat je deed".
- Gegroepeerd per week, aflopend chronologisch (nieuwste week bovenaan):
  - Weekkop: "WEEK {nr} · {startdag}–{einddag} {maand}" (bold, uppercase, tracking) + rechts "{x} van {y} gedaan"
  - Kaart met regels per training: datumblok (dag-afk kleine caps + daggetal) + titel + subtekst ("zwaarte {cijfer}" en/of "{n} berichten" gescheiden door "·") + status-Tag + chevron
    - Tags gezien: "Gedaan" (success-soft/success-text), "Deels" (accent-soft/accent-text), "Gestopt" (accent-soft/accent-text — ZELFDE styling als "Deels", niet te onderscheiden op kleur, alleen op label), "Afgemeld" (subtle/neutral), "Niet ingevuld" (subtle/neutral)
  - Een rij met status "Niet ingevuld" (bv. "Wedstrijd 400m" / "tik om snel in te vullen") navigeert naar 5.7 Nog invullen i.p.v. 4.8 — wedstrijd-rijen zonder afronding linken dus naar de invul-flow, afgeronde trainingen linken naar 4.8 Training terugkijken (read-only review)
- Footer: "Scroll verder voor oudere trainingen" (hint tekst, impliceert infinite scroll / paginering bij scrollen, geen expliciete "meer laden"-knop)
- TabBarAtleet, "Week" blijft actief (dit is een subscherm van Week, geen eigen tab).
- "{n} berichten" subtekst-detail is nieuw: duidt op chat-berichten die gekoppeld zijn aan een training (via 5.9 Training koppelen) — het aantal gekoppelde chatberichten voor die training wordt hier getoond.

## 4.8 Training terugkijken (node 144:1104)
TopBar met terug, titel = trainingstitel bv. "Tempo 4×300m", subtitel "{dag} {datum} · {tijd} · {locatie}" bv. "Wo 26 nov · 17:55 · Atletiekbaan".
- Kaart "Jouw afronding": titel + status-Tag (bv. "Deels") + 2 statchips (bg/bg kleur, niet card): "Zwaarte" / "{cijfer} · {woordlabel}" bv. "8 · zwaar", en "Gestopt bij" / "rep {x} van {y}" (dit tweede chip toont alleen bij status "Deels"/"Gestopt", niet bij "Gedaan") + vrije-tekst opmerking van de atleet in quotes: `"Laatste rep benen helemaal vol, kuit voelde stijf."`
- "SCHEMA EN JOUW TIJDEN" kaart: hergebruikt SchemaRow maar met EXTRA kolom/rol "Resultaat" — per herhaling (rep) een losse regel toont "{oefening} · rep {n}" met doel-tijd (Doel-kolom) en een rechter kolom "Resultaat" (groene, bold tekst) met de werkelijk behaalde tijd, of het woord "gestopt" voor een rep die niet is afgemaakt. Warming-up/inleidende regels tonen geen Resultaat-kolom (gewoon Regel-rol).
  - Nieuw datamodel-detail: per-herhaling resultaten (niet alleen een samenvatting) moeten dus opgeslagen worden — waarschijnlijk een resultaat-array/tabel gekoppeld aan completion_results, met per rep een eigen tijd of "gestopt"-marker.
- "KLACHT" kaart (alleen als er een klacht is gemeld): "{locatie} · {pijncijfer}/10" bold + "{aard} · {moment}" bv. "Stijfheid · na rep 3"
- "REACTIE COACH" kaart (klikbaar → 5.8 Chat met coach): icon/msg + "{coachnaam} · {n} berichten" (accent-text) + chevron, en een preview van het laatste bericht van de coach als losse paragraaf eronder.
- Actie: "Bespreek deze training" (donkere knop, ink-bg) — full-width → waarschijnlijk ook naar 5.8 Chat met coach, met de training al gekoppeld/vooraf ingevuld (zie 5.9 Training koppelen)
- Dit scherm toont GEEN TabBarAtleet (modal/subscherm-gevoel, opent vanuit 4.7).

## 4.9 Afmelden (node 169:1331) — bottom sheet
- Titel: "Kun je niet (volledig) trainen?"
- Subtekst: "Eén tik is genoeg. Je coach krijgt direct bericht."
- 4 opties (kaart, elk klikbaar):
  - "Ziek" / "Afmelden, verder niets invullen" → 4.11 Afgemeld
  - "Kan niet" / "Andere afspraak, school of werk" → 4.11 Afgemeld
  - "Ik kom later" / "+15, +30 of +60 minuten" → 4.11 Afgemeld (met tijd-aanpassing, geen aparte node voor de 15/30/60-keuze zelf — waarschijnlijk inline chips op dit scherm of op 4.11, judgment call: voeg een sub-stap/chips toe bij deze keuze)
  - "Klacht of blessure" (accent-soft achtergrond, uitgelicht als belangrijkste/aparte flow) / "Tik aan waar; je coach past je training aan" → 4.10 Klacht vooraf
- Actie: "Toch gewoon trainen" (outline, full-width) = annuleren/sluiten
- Functioneel: "Ziek"/"Kan niet"/"Ik kom later" zijn alle 3 varianten van `training_assignments`/afmelden met een reden-enum (ziek/kan_niet/later), en gaan naar hetzelfde 4.11 bevestigingsscherm met een reden-specifieke tekst. "Klacht of blessure" is een aparte, rijkere flow (4.10) die naast afmelden ook een klacht-record aanmaakt.

## 4.10 Klacht vooraf (node 13:799) — bottom sheet over gedimde achtergrond (training-titel nog half zichtbaar)
- Titel: "Waar heb je last van?"
- Subtekst: "Je coach ziet dit vóór de training en past je schema aan."
- "Tik waar je het voelt" — lichaamskaart met 2 silhouetten (Voorkant/Achterkart), SVG met aanklikbare pijnpunten (stippen op het lichaam); screenshot toont 2 rode gemarkeerde punten op de voorkant als voorbeeld (bovenbeen en kuit/enkel-gebied)
- "Hoeveel pijn?" + rechts uitgelijnd huidige waarde "{cijfer}/10" (accent-kleur) — schaal 1-10 chips, labels eronder "Licht" / "Ondraaglijk" (ANDERE eindlabels dan 5.16/4.10's RPE-schaal die "Heel licht"/"Maximaal" gebruikt — bevestigt: dit is een aparte pijn-schaal met eigen eindlabels, niet de RPE-inspanningsschaal)
- "Wat kun je wel?" — los-klikbare chips (multi-select of single-select? in Figma toont 1 chip (ink/zwart) geselecteerd: "Alleen kracht", de andere 2 ongeselecteerd (chip/grijs): "Alleen loopwerk", "Niets" — gedrag lijkt single-select, judgment call: single-select radio-achtige chips)
- Actie: "Stuur naar coach" (primary, accent, full-width)
- Dit is de "klacht vooraf" (voor de training) variant — ter onderscheid van de bestaande coach-kant ComplaintDetail (die klachten NA de training behandelt, zie 5.3 Afronden – klachten voor de atleet-kant van na-de-training-klachten). Gebruikt waarschijnlijk dezelfde `complaints`-tabel met een vlag/timing-veld (vooraf vs. tijdens/na) — moet gecontroleerd worden tegen bestaande complaints-schema uit sectie 3.

## 4.11 Afgemeld (node 169:1369)
TopBar (geen terug): subtitel "{dag kort} {datum}" bv. "Di 2 dec", titel "Vandaag".
- Kaart "Afgemeld": icon/check (success-soft) + "Afgemeld: {reden}" bold bv. "Afgemeld: ziek" + "{coachnaam} heeft het bericht · {tijd}" bv. "Mark Koster heeft het bericht · 14:02" + vrije tekst-reactie bv. "Beterschap! Je hoeft verder niets te doen." (LIJKT een vaste/automatische bevestigingstekst per reden, geen echte coach-reactie — judgment call: dit is systeemtekst, geen chatbericht) + knop "Ongedaan maken" (outline, full-width) → 4.3 (zet afmelding terug, alleen mogelijk vóór de training zelf begint, aannemelijk)
- "VOLGENDE TRAINING" kaart: zelfde patroon als 4.5/4.2 (datumblok + titel + info + chevron) → 4.6
- Link-kaart: "Iets toevoegen? Stuur {coachnaam} een bericht" → 5.8 Chat met coach
- Reden-teksten voor "Afgemeld: {reden}" zijn waarschijnlijk: "ziek", "kan niet", "kom later" (overeenkomstig de 3 opties uit 4.9) — bij "kom later" zou de titel wrs "Kom later: +{n} min" zijn i.p.v. "Afgemeld: ..." (geen aparte node gezien voor die variant, judgment call nodig bij bouwen)
- TabBarAtleet, "Vandaag" actief.

## 4.12 PR invullen (node 159:1558) — bottom sheet
- Titel: "Wat is je max op {oefening}?" bv. "Wat is je max op back squat?"
- Subtekst: "Je schema werkt met percentages. Met je max (1 herhaling) rekenen we het gewicht voor je uit."
- Invoerveld: label "{Oefening} · max 1 herhaling" bv. "Back squat · max 1 herhaling", waarde bv. "100 kg" (numeriek, eenheid kg — voor looponderdelen zou de eenheid tijd zijn, zie 5.15 Nieuw PR met "55,10" seconden-notatie, dus het invoerveld/eenheid is disciplineafhankelijk)
- Chips (single-select, radio-gedrag): "Getest" (default/grijs) vs "Geschat" (geselecteerd = zwart/ink) — vlag of de PR een gemeten/getest waarde is of een schatting
- Hint: "Weet je het niet precies? Een schatting is goed. Je coach kan het aanpassen."
- Knoppen: "Later" (outline) + "Opslaan" (primary, accent)
- Dit scherm wordt voor MEERDERE oefeningen na elkaar getoond (1 PR per keer) wanneer een atleet meerdere PR's nog moet invullen — vanuit 4.2 "Vul je PR's in" link. Database: waarschijnlijk 1 PR-record per {atleet, discipline/oefening} met velden waarde, eenheid, is_geschat (boolean), datum.

## 4.13 Vandaag – zonder internet (node 186:1333)
Zelfde donkere Kop-structuur als 4.3 (training vóór de training, incl. countdown-pill "Over 6 uur").
- Extra offline-banner direct onder de Kop (subtle bg, rounded 12px): icon/wifi (doorgestreept) + "Geen internet. Je schema is opgeslagen; afronden kan gewoon, we versturen het later."
- Rest van de content is IDENTIEK aan 4.3: blokken (Warming-up/Tempo/Kracht) met SchemaRow-tabellen, "Omgerekend met jouw PR"-notice.
- "Demo: afronden zonder internet →" (demo-only knop, niet bouwen) → 5.17 Opgeslagen zonder internet
- Actie: "Afmelden of klacht melden" (zelfde als 4.3)
- TabBarAtleet, "Vandaag" actief.
- Bevestigt: het schema zelf wordt gecachet/opgeslagen lokaal (service worker / IndexedDB) zodat de atleet ook zonder verbinding zijn schema kan zien en kan afronden; de afronding wordt in een wachtrij gezet tot er weer verbinding is (zie 5.17). Dit is een PWA-offline-requirement die invloed heeft op de architectuur: de "Vandaag"-data en de completion-submit-actie moeten offline-vriendelijk zijn (cache-first fetch + background sync / retry-queue voor submits).

## 4.14 Vandaag – training afgelast (node 186:1412)
TopBar (geen terug): subtitel "{dag kort} {datum}" bv. "Di 2 dec", titel "Vandaag".
- Warn-kaart (warn-soft/warn-line, zelfde stijl als de "nog niet ingevuld"-banner in 4.3 maar nu een hele kaart i.p.v. inline banner): witte icon-cirkel met icon/x + "Afgelast: {reden}" bold bv. "Afgelast: onweer" + "{trainingstitel} · {tijd}" bv. "Tempo 300m + kracht · 17:30" + vrije quote-tekst met toeschrijving: `"Training van vandaag gaat niet door: onweer. Woensdag gewoon kracht om 18:00." – Mark` (dit is dus de letterlijke reden/boodschap die de coach meegeeft bij het afgelasten, zie coach-kant CancelOrMoveDialog cancel_reason/cancel_message velden — bevestigt hergebruik van die velden)
- "VOLGENDE TRAINING" kaart (zelfde patroon) → 4.6
- Link-kaart: "Vraag stellen aan {coachnaam}" → 5.8
- TabBarAtleet, "Vandaag" actief.
- State: toont wanneer de coach de training van vandaag heeft afgelast (training.status = cancelled, zie bestaande cancel-flow uit sectie 2).

## 4.16 Vandaag – donkere modus (node 186:1487)
Dit is de DONKERE-MODUS variant van 4.3 (Vandaag – vóór de training), gebruikt als preview-scherm vanuit 5.22 Instellingen ("Bekijk de donkere modus"). Zelfde content/structuur als 4.3 maar met donker kleurenpalet:
- Achtergrond: `#121316` (dit is NIET hetzelfde als de bestaande `--color/ink` token (#15171a) — het is een apart, iets donkerder dark-mode-canvas-kleur)
- Kop-tekst muted: `#9a968f` (dark-mode variant van muted), kop-tekst wit: `#f2f0ed` (dark-mode variant van wit/ink-tekst)
- Blok-kaarten: bg `#1d1e22`, dividers `#2c2d32`
- SchemaRow-rijen in dark mode zijn VEREENVOUDIGD t.o.v. licht: GEEN aparte kolom-koppen (Oefening/Volume/Doel/Rust labels ontbreken), gewoon oefening-naam + losse waarden op een rij gescheiden door spaties (bv. "300m  4×  42–43 s  5:00") — ofwel een bewuste compactere dark-mode-weergave, ofwel een vereenvoudigde placeholder-versie specifiek voor dit preview-scherm (judgment call: waarschijnlijk gewoon dezelfde SchemaRow-component met dark-mode kleuren toepassen, de kolom-koppen weglaten is mogelijk een Figma-mockup-vereenvoudiging, niet per se bewust — bij bouwen: gewoon de normale SchemaRow hergebruiken met dark tokens, inclusief koppen, tenzij het design system iets anders aangeeft)
- Actieknop "Afmelden of klacht melden": dark-ghost stijl (bg `#1d1e22`, border `#2c2d32`, tekst wit)
- TabBar dark: bg `#18191c`, border `#2c2d32`, actief-icoon kleur `#e2572f` (LET OP: dit is een ANDERE accent-tint dan de lichte modus se accent `#c8441f` — mogelijk een aangepaste, iets lichtere accent-variant specifiek voor dark mode leesbaarheid op zwart, of gewoon een kleine onnauwkeurigheid in de mock. Icoon-namen in de tabbar zijn ook anders aangeduid (icon/calc voor Progressie, icon/users voor Profiel i.p.v. icon/trend en icon/user) — waarschijnlijk gewoon verkeerd benoemde asset-variabelen in de Figma-export, niet functioneel anders; bij bouwen gewoon dezelfde TabBarAtleet-component met een dark-token-set hergebruiken.
- Dit bevestigt: een systeemwide dark-mode kleurenpalet moet worden toegevoegd (CSS custom properties / Tailwind dark: variant), gekoppeld aan de "Systeem/Licht/Donker"-instelling uit 5.22. Gezien de scope (volledige dark-mode-theming van de hele app) en dat dit buiten de met Figma 1-op-1 gespecificeerde schermen valt, stel ik voor dark-mode als aparte, latere taak te behandelen (niet blocking voor sectie 4/5 functionaliteit) tenzij de gebruiker expliciet vraagt het nu al overal door te voeren.

## Gedeelde observaties batch 1
- TabBarAtleet (5 tabs: Vandaag/Week/Chat/Progressie/Profiel) is een vaste component, al meerdere keren gezien (ook in 5.18) — bouw 1 gedeelde TabBarAtleet-component.
- "Vandaag" is functioneel één route met server-gedreven state (wachten op coach / vóór / na / rustdag / zonder internet / afgelast), net als vermoed. De Kop-sectie wisselt tussen licht (TopBar, geen training vandaag) en donker (ink-bg hero, wél een training vandaag) afhankelijk van of er een training gepland staat.
- SchemaRow-tabel-component (Oefening/Volume/Doel/Rust) wordt 1-op-1 hergebroken van de coach-kant, bevestigd door identieke kolomnamen/labels in de Figma code (`imgIconTrophy` style re-use patterns, "Doel" label voor intensiteit-kolom).
- "Omgerekend met jouw PR"-notice is een nieuw gevonden requirement: percentage-gebaseerde intensiteit (bv. "Back squat · 85%") moet voor de atleet worden omgezet naar een absoluut gewicht aan de hand van hun eigen PR (1RM) voor die oefening. Moet berekend worden server- of clientside met athlete PR-data gekoppeld aan exercise-naam — vereist een duidelijke matching-sleutel tussen exercise-naam en PR-discipline (mogelijk een normalisatie/mapping nodig, bv. "Back squat" ⇄ PR-discipline "Back squat").
