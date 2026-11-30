# Figma-notities sectie 5 (5.1 – 5.14)

Bron: Figma file `ufuEqDdbolQruZKhxWAUPf`. Vervolg op docs/figma-sectie5-notes-5.15-5.23.md (dat bestand dekt 5.15-5.23 al).

## 5.1 Afronden – snel (node 156:1153)
TopBar met terug, titel "Training afronden", subtitel "{trainingstitel} · {dag} {datum}" bv. "Tempo 300m + kracht · di 2 dec".
- Label: "Klaar in 2 tikken · alles volgens schema" (geen stappen-indicator zoals 5.2-5.5 — dit IS de kortere 1-staps flow)
- "Wat heb je gedaan?" radiogroep (4 opties, zelfde copy overal in de app):
  - Gedaan / "Alles volgens schema" (standaard geselecteerd op dit scherm)
  - Deels / "Niet alles, of aangepast" → navigeert naar 5.2 (verlaat de snelle flow, begint de volledige 4-staps flow)
  - Gestopt / "Door pijn of een klacht" → 5.2
  - Niet gedaan / "Niet getraind" → 5.2
- "Hoe zwaar was het?" schaal 1-10 (zelfde als eerder gezien), labels "Heel licht"/"Maximaal"
- Hint (accent-text): "Voorgesteld: {cijfer}, zoals je coach verwachtte. Klopt het niet? Tik een ander cijfer." — NIEUW: de coach kan dus een verwachte zwaarte/RPE vooraf instellen per training (een "verwachte intensiteit"-veld op de training of het blok), en de app toont dat als voorgestelde default-waarde bij het afronden.
- Link: "Tijden of opmerking toevoegen (optioneel)" → 5.4 Afronden – resultaten (direct naar resultaten-stap, slaat 5.2/5.3 over in de snelle flow)
- Actie: "Versturen naar coach" (primary, full-width) — bij "Gedaan" is dit de ENIGE knop nodig (vandaar "2 tikken": zwaarte kiezen + versturen)
- Dit scherm is dus de ingang vanuit 4.4 "Training klaar?"/"Training afronden" — als de atleet "Deels/Gestopt/Niet gedaan" kiest, springt de flow naar de langere 5.2-5.6 wizard.

## 5.2 Afronden – hoe ging het (node 14:608) — stap 1 van 4
TopBar met terug, titel "Training afronden", subtitel = trainingstitel + datum.
- Voortgangsbalk: 4 segmenten (rechthoekjes), huidige stap + voltooide stappen in accent-kleur, rest in `line`-kleur. Label eronder: "Stap {n} van 4 · {stapnaam}" bv. "Stap 1 van 4 · Hoe ging het"
- "Wat heb je gedaan?" radiogroep — zelfde 4 opties als 5.1, maar nu is "Gestopt" de geselecteerde (voorbeeld toont iemand die bij 5.1 "Gestopt" koos). Kiezen van "Gedaan" hier navigeert TERUG naar 5.1 (⟶ 5.1 in de layer-naam) — bevestigt: "Gedaan" hoort bij de korte flow, de andere 3 opties horen bij de lange flow.
- "Hoe zwaar was het?" schaal 1-10 (zelfde patroon)
- Invoerveld: "Toelichting bij de zwaarte (optioneel)" — vrije tekst, placeholder/voorbeeld "Vanochtend 2 uur gezwommen, benen al moe"
- Acties: GEEN "Vorige"-knop op stap 1 (enkel "Volgende", primary, full-width) — logisch, er is geen stap 0.
- Navigatie: Volgende → stap 2 = 5.3 Afronden – klachten (ALTIJD, ook al koos je "Gedaan"? Nee — vermoedelijk wordt 5.3 overgeslagen als "Gedaan" gekozen is EN er geen klacht hoeft te worden gemeld; maar aangezien "Gedaan" terug naar 5.1 linkt, is deze stap 1 eigenlijk alleen bereikbaar via Deels/Gestopt/Niet gedaan, dus klachten-stap is relevant voor alle paden hiervandaan — judgment call: toon stap 2 (klachten) altijd in deze 4-staps flow, met een manier om "geen klacht" aan te geven door niets op de lichaamskaart te selecteren en gewoon door te gaan).

## 5.3 Afronden – klachten (node 14:808) — stap 2 van 4
Voortgangsbalk: label "Stap 2 van 4 · Klacht".
- Kaart (accent-soft, alleen tonen als er een eerdere klacht bekend is): "Zelfde als vorige keer?" + "{locatie} · {aard} · {datum vorige keer}" bv. "Kuit rechts · stijfheid · wo 26 nov" + knop "Ja, zelfde" → 5.4 (slaat de rest van deze stap over, hergebruikt de vorige klacht-data)
- "TIK WAAR JE HET VOELT" — zelfde lichaamskaart-component (Voorkant/Achterkant) als 4.10, nu met een ANDER quirk: meerdere plekken kunnen tegelijk geselecteerd zijn, getoond als verwijderbare chips eronder: "Gekozen plekken" rij met bv. "Enkel links ✕" (chip met kruisje = deselecteren) — dus dit scherm ondersteunt MEERDERE klachtlocaties tegelijk (anders dan 4.10 dat er maar 1 leek te tonen, al was dat mogelijk ook multi — bevestigd hier door de expliciete "Gekozen plekken"-lijst met verwijderbare chips).
- Per geselecteerde plek een eigen pijnschaal-sectie: "{pleknaam} · hoeveel pijn?" (uppercase label) + schaal 1-10 (kleinere variant, 34px hoog i.p.v. 40px) — in het voorbeeld zijn 1-6 allemaal accent-gekleurd (geselecteerd t/m 6, d.w.z. de waarde IS 6 en de balk vult zich tot en met het gekozen cijfer, ANDERS dan de RPE-schaal elders waar maar 1 cijfer accent-gekleurd is — bevestigt: de pijnschaal-component is een "gevulde balk t/m waarde"-stijl, de RPE/zwaarte-schaal is een "los geselecteerd blokje"-stijl. Twee verschillende Chip/Schaal-varianten nodig.)
- "SOORT (MAG JE OVERSLAAN)" — multi-select chips: "Plotseling" (geselecteerd, zwart), "Stijfheid", "Kramp", "Zeurend", "Oude blessure", "Weet ik niet" (alle grijs/niet geselecteerd in voorbeeld)
- Acties: "Vorige" (outline) + "Volgende" (primary) — dit is de eerste stap mét een "Vorige"-knop.
- Bevestigt complaints-datamodel-uitbreiding: een complaint kan meerdere lichaamslocaties hebben, elk met eigen pijncijfer, plus 1 gedeeld "soort"-multi-select veld (of misschien ook per locatie — judgment call: aangezien er maar 1 "Soort"-sectie getoond wordt ongeacht hoeveel plekken gekozen zijn, lijkt het 1 gedeeld soort-veld voor de hele klacht te zijn, niet per locatie).

## 5.4 Afronden – resultaten (node 14:685) — stap 3 van 4
Voortgangsbalk: label "Stap 3 van 4 · Tijden (optioneel)".
- Hint: "Alles staat al op je doeltijd. Pas alleen aan wat anders was." (bevestigt: resultaat-velden zijn vooraf ingevuld met de doelwaarde — de atleet hoeft alleen af te wijkende reps te corrigeren)
- "Inspreken"-chip (icon/mic, pill-vorm) + placeholder-voorbeeld: `bijv. "42 6, 42 9, gestopt"` — SPRAAK-NAAR-TEKST invoer voor resultaten (uitspreken van tijden i.p.v. los typen per veld). Dit is een NIEUW gevonden requirement: Web Speech API of vergelijkbaar, resultaat wordt geparsed naar losse rep-waarden. Gezien scope/complexiteit (taal, exacte parsing van uitgesproken tijden), markeer dit als "nice to have, mag als simpele/eventueel ontbrekende feature gebouwd worden met een duidelijke tekst-invoer als fallback" tenzij de gebruiker expliciet vraagt dit volledig te implementeren.
- Per blok (Tempo, Kracht, …) kaart met titel + "Doel {doelwaarde}" of "Niet gedaan door klacht" (afhankelijk van of het blok wel/niet is uitgevoerd), en per oefening/rep een SchemaRow-regel met EXTRA "Resultaat"-kolom (kopregel-label nu "Gedaan" i.p.v. "Rust" in de rust-kolom-positie — judgement call: de kolomkop wisselt naar "Gedaan" wanneer de Resultaat-kolom actief is):
  - Resultaatwaarden kunnen zijn: een ingevulde tijd (groen, bv. "42,6 s"), leeg "—" (grijs, nog niet ingevuld / niet bereikt), of een expliciete status-tekst in accent-kleur zoals "Gestopt" (rep werd niet voltooid)
  - Bij "Gestopt" op een specifieke rep: een los invoerveld verschijnt: "Waarom gestopt bij rep {n}?" (vrije tekst)
  - Blokken die helemaal niet gedaan zijn (bv. Kracht na een klacht) tonen alle resultaten als "—" en de blok-subtekst wordt "Niet gedaan door klacht" i.p.v. de gebruikelijke tijd/locatie-info
- Acties: "Overslaan" (outline) + "Volgende" (primary) — resultaten zijn dus optioneel, mogen worden overgeslagen.
- Database-bevestiging: per-herhaling resultaten moeten worden opgeslagen (zie ook 4.8), inclusief een "gestopt"-status per rep en een optionele toelichtingstekst per afgebroken rep.

## 5.5 Afronden – versturen (node 14:906) — stap 4 van 4
Voortgangsbalk: alle 4 segmenten accent-kleur (laatste stap). Label "Stap 4 van 4 · Versturen".
- "Samenvatting"-kaart (compacte key-value rijen, geen kaart-padding tussen rijen behalve dividers): Status ("Gestopt"), Zwaarte ("8 / 10" — hier genoteerd als "Zwaarte (sRPE)" in de laag-naam, bevestigt: de zwaarte-schaal = sessie-RPE, een bekend trainingsconcept), per blok een rij met samenvatting (bv. "Tempo 300m" / "2 van 4 reps · gem. 42,8 s"), en als laatste "Klacht" rij (accent-kleur tekst) met "{locatie} · {pijn}/10 · {soort}" bv. "Enkel links · 6/10 · plotseling"
- Los invoerveld (uitgelicht met dikkere ink-rand): "Opmerking voor je coach" (label) + vrije tekst area, met wederom een "Inspreken in plaats van typen"-chip eronder (spraak-naar-tekst voor de vrije opmerking, zelfde judgment call als bij 5.4)
- Privacy-notice (bg/line kaart): icon/user + "Alleen {coachnaam} ziet je klachtgegevens." — BELANGRIJK: bevestigt expliciet dat klachtgegevens privacy-gevoelig zijn en standaard maar met 1 coach gedeeld worden (relevant voor multi-coach atleten, zie 5.18 Chats "Wie ziet wat?")
- Acties: "Vorige" (outline) + "Versturen naar coach" (primary) — dit maakt de completion/klacht-records definitief aan en stuurt ze naar de coach.

## 5.6 Verzonden (node 14:957)
Full-screen bevestiging, geen TopBar.
- Icoon: check in groene cirkel (success-soft, 72px)
- Titel: "Verstuurd naar {coachnaam}" bv. "Verstuurd naar Mark"
- Subtitel: "Je training staat op {status}. Je coach heeft een melding over je {klacht-locatie} gekregen." bv. "Je training staat op Gestopt. Je coach heeft een melding over je enkel gekregen." (deze zin past zich dynamisch aan op status + wel/geen klacht — als er geen klacht is, waarschijnlijk een kortere variant zonder de klacht-clausule, judgment call nodig bij bouwen)
- "Wat gebeurt er nu?" kaart met bullet-lijst (3 punten, kunnen contextafhankelijk zijn):
  - "{Coachnaam} ziet je klacht direct bovenaan zijn overzicht." (alleen relevant als er een klacht is)
  - "Komende trainingen kunnen worden aangepast; je krijgt dan een melding."
  - "De reactie van je coach komt in de chat."
- Kaart "Reactie coach" (subtle bg, alleen tonen als de coach al gereageerd heeft op EEN eerdere afronding/klacht — in dit voorbeeld toont het een bericht van eerder op de dag): "{tijdsaanduiding} · {coachnaam}, {tijd}" bv. "Later · Mark Koster, 20:31" + berichttekst + "Open gesprek →" (accent-kleur) → 5.8
- Link: "Afronding wijzigen" → 5.16 (zie sectie 5.15-5.23 notities, al gebouwd beschreven daar)
- Actie: "Terug naar Vandaag" (dark/ink-knop, full-width)

## Gedeelde observaties (lopend, batch 1)
- De 4-staps afrond-wizard (5.2→5.3→5.4→5.5) correspondeert met: 1=Hoe ging het, 2=Klacht, 3=Resultaten (vermoedelijk 5.4), 4=Versturen (vermoedelijk 5.5) — te bevestigen zodra 5.4/5.5 opgehaald zijn.
- "Gedaan" is STEEDS een uitstap naar de korte 5.1-flow, nooit stap 1 van de lange flow zelf — de lange flow (5.2-5.6) is dus functioneel alleen bereikbaar/zinvol voor Deels/Gestopt/Niet gedaan.
- RPE/zwaarte-schaal (1 blokje accent) vs. pijn-schaal (gevulde balk t/m waarde) zijn 2 visueel verschillende varianten van hetzelfde onderliggende "Schaal 1-10"-component — bouw ze als 2 props/varianten van 1 component (`fillMode: "single" | "fill"`).
