# Figma — bevindingen sectie 0 & Componenten (fase 0)

Opgehaald via Figma MCP (fileKey `ufuEqDdbolQruZKhxWAUPf`, root node `7:35`).
Volledige node-ID-lijst van alle 150 schermen (secties 1–9, excl. 7) staat in
`docs/figma-node-map.json` (gegenereerd uit `get_metadata` op `7:35`, daarna
geverifieerd: aantal gevonden schermen per sectie klopt exact met de aantallen
in de opdracht: 1→10, 2→17, 3→14, 4→16, 5→23, 6→5, 7→2 (niet bouwen), 8→26, 9→24).

## Design tokens — exacte hexwaarden (`get_variable_defs`)

| token | hex | token | hex |
|---|---|---|---|
| bg | #f4f3ef | muted | #5f6368 |
| ink | #15171a | muted-2 | #4a4e54 |
| ink-2 | #22252a | on-dark-muted | #b9bcc2 |
| card | #ffffff | line | #e2e0d9 |
| accent | #c8441f | divider | #efede7 |
| accent-soft | #fce9e2 | chip | #e8e6e0 |
| accent-text | #7a2710 | subtle | #edece8 |
| accent-light | #f0a68c | border | #d5d3cc |
| success | #2f6b3f | white | #ffffff |
| success-soft | #e1efe4 | overlay | #3a3c40 |
| success-text | #22502f | warn-soft | #fff1cc |
| note | #fff6d6 | warn-line | #e0b44c |

**`accent-dark` kon ik nergens in het bestand vinden** (niet in de Componenten-sectie,
niet in secties 0/1, niet in Button/Chip/Tag/TopBar/Invoerveld/Tab bars). Mogelijk een
hover/pressed-state die als losse variable bestaat maar nergens als stijl is toegepast,
of een token dat pas in een nog te bouwen/te lezen scherm wordt gebruikt. **Vraag aan
gebruiker**: bestaat deze nog ergens, of mogen we 'm afleiden (bijv. accent 15–20% donkerder)?
Bonus: er bestaat ook een **`ink-3` (#33373d)**, niet genoemd in de opdracht — mogelijk
een extra tussentint, niet gebruikt tenzij een scherm 'm nodig blijkt te hebben.

## Componenten-sectie (node `7:52`) — telt maar 9 directe kinderen

Figma's "Componenten"-sectie bevat alleen: `Sectietitel` (tekst), `Chip` (3:32),
`Button` (3:39), `Tag` (3:46), `Tab bar Coach` (7:138), `Tab bar Atleet` (7:219),
`Top bar` (7:230), `Invoerveld` (7:246), `Schema-regel` (7:271).

**Niet aanwezig als los Figma-component** (ook niet als naam elders in het hele bestand,
geverifieerd met een full-text search): `Sidebar`, `Panel`, `ListRow`, `Toggle`,
`SegmentedControl`, `Dialog`, `Toast`, `PainScale`, `BodyMap`, `ChatBubble`,
`TrainingContextChip`. `Avatar` komt wel 95× voor, maar steeds als ad-hoc frame
binnen een scherm, niet als gedefinieerd component met varianten.
→ Voorstel: deze bouwen we in fase 1 af vanuit hun eerste daadwerkelijke gebruik in
een scherm (bijv. PainScale uit 4.10/5.3, BodyMap uit 3.3/4.10, Dialog uit de
laptop-stappen in sectie 8/9, Toast uit een willekeurige afrond-flow), niet nu al
verzonnen. Flag dit aan de gebruiker in de fase-0-afsluiting.

## 0.1 Uitgangspunten (letterlijke tekst)

- De app is voor vóór en ná de training; tijdens het trainen hoeft niemand iets in te vullen.
- Zo lui mogelijk: afronden met één tik vanuit een melding of widget, alles staat al ingevuld.
- Eén schemaformaat voor lopen én kracht: oefening · volume · doel · rust.
- De coach plant zelf, met sjablonen of met een upload (Excel, PDF, foto). Percentages worden per atleet omgerekend met diens PR.
- Klachten zijn gezondheidsgegevens: aparte toestemming, alleen zichtbaar voor de eigen coach(es), altijd te verwijderen.
- Werkt ook zonder internet op de baan; op de laptop via de webversie.

(Let op: hier staat "upload (Excel, **PDF, foto**)" — de opdracht noemt alleen Excel/CSV.
Mogelijke uitbreiding t.o.v. de opdracht; voorlopig alleen Excel/CSV bouwen zoals de
opdracht zegt, en dit als openstaande vraag markeren.)

## 0.2 Rollen (letterlijke tekst)

- **Atleet** — Ziet het schema, meldt zich af, rondt af · Houdt PR's bij en chat met de coach(es) · App en web
- **Coach** — Plant, uploadt en publiceert trainingen · Volgt afrondingen en klachten op, beheert groepen · App en web
- **Beide** — Eén account kan coach én atleet zijn; wisselen via Profiel
- **Ouder of verzorger** — Geeft toestemming voor atleten onder 16, via de mail
  (→ geen eigen rol/account in de datamodel nodig, alleen een e-mailadres + toestemmingsstatus op het atleet-record)

## 0.3 Statussen (letterlijke labels, incl. kleur-tone)

- Training (coach): **Concept** (neutral/chip) · **Gepubliceerd** (success) · **Afgelast** (accent/rood)
- Afronding (atleet kiest): **Gedaan** (success) · **Deels** (accent) · **Gestopt** (accent) · **Niet gedaan** (neutral)
- Automatisch: **Afgemeld** (neutral) · **Niet ingevuld** (neutral)
- Afgemeld = vooraf afgemeld. Niet ingevuld = 24 uur na de training nog niets.
- Presentie = (gedaan + deels) ÷ (gepland − afgemeld)  ← exacte formule voor 3.4/8.20 Presentie-scherm

## 0.4 Eén schemaformaat — LET OP: kolomlabel is "Doel", niet "Intensiteit"

De `SchemaRegel`-component (Figma node `7:271`, varianten Kop/Regel) toont kolommen
**Oefening · Volume · Doel · Rust**. De onderliggende prop heet in de Figma-code wel
`intensiteit`, en de opdracht noemt het veld overal "Intensiteit" — dus: UI-label in
de app moet **"Doel"** zijn (letterlijk uit Figma), databaseveld/variabele mag
`intensiteit` blijven heten (Engels, zoals de conventie voorschrijft voor code).

Voorbeeldregels uit Figma (ter illustratie van het dataformaat, géén testdata):
- Tempo-blok: 300m · 4× · 42–43 s · 5:00, en 150m uitlopen · 2× · 80% · 3:00
- Kracht-blok: Back squat · 4×3 · 85% 1RM · 2:00, en Box jumps · 3×5 · Explosief · 1:30

## 0.5 Prototype — startpunten (16 stuks, voor doorklik-navigatie-check)

1 Nieuwe gebruiker · 2 Terugkerende gebruiker · 3 Atleet–Vandaag · 4 Atleet–melding na
de training · 5 Atleet–widget · 6 Atleet–wedstrijd invullen · 7 Atleet–zonder internet ·
8 Atleet–training afgelast · 9 Coach–eerste keer · 10 Coach–Overzicht · 11 Coach–
dagsamenvatting · 12 Web–inloggen & coach · 13 Web–coach melding · 14 Web–atleet ·
15 Web–atleet melding na training · 16 Web–training afgelast

## Nog niet gelezen

0.6 "Inhoud – alle schermen" (194:1682, waarschijnlijk een overzichtstabel — mogelijk
overbodig naast `figma-node-map.json`), 0.7 "Archief" (194:1792, vermoedelijk oude
versies/afgevoerde ideeën, laag prioriteit), en 2 proces-notities ("Feedback ronde 3 –
synthese & planning" 136:923, "Verwerkte feedback" 88:1013 — ontwerp-feedback-geschiedenis,
geen functionele spec). Nog op te halen indien gewenst.
