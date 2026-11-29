import { useState } from 'react'
import {
  Button,
  Chip,
  Tag,
  TopBar,
  InputField,
  SchemaRow,
  TabBarCoach,
  TabBarAthlete,
  type CoachTab,
  type AthleteTab,
} from '../components'

// Toont alle gebouwde componenten en hun varianten, zoals gevraagd in CLAUDE.md / fase 0.
// Niet-bevestigde componenten (Panel, ListRow, Avatar, Toggle, SegmentedControl, Dialog, Toast,
// PainScale, BodyMap, ChatBubble, TrainingContextChip, Sidebar) komen hier bij zodra ze in fase 1
// uit een echt scherm zijn afgeleid.
export function ComponentsPage() {
  const [chipSelected, setChipSelected] = useState(false)
  const [coachTab, setCoachTab] = useState<CoachTab>('overzicht')
  const [athleteTab, setAthleteTab] = useState<AthleteTab>('vandaag')

  return (
    <div className="min-h-screen bg-bg p-8 font-sans text-ink">
      <h1 className="mb-8 font-heading text-2xl font-bold">Coach Atleet — componenten</h1>

      <Section title="Button">
        <div className="flex gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="dark">Dark</Button>
          <Button variant="outline">Outline</Button>
        </div>
      </Section>

      <Section title="Chip">
        <div className="flex gap-3">
          <Chip label="Default" selected={false} onClick={() => setChipSelected(false)} />
          <Chip label="Selected" selected={chipSelected} onClick={() => setChipSelected(true)} />
        </div>
      </Section>

      <Section title="Tag">
        <div className="flex gap-3">
          <Tag label="Accent" variant="accent" />
          <Tag label="Success" variant="success" />
          <Tag label="Neutral" variant="neutral" />
        </div>
      </Section>

      <Section title="TopBar">
        <div className="max-w-sm space-y-4 bg-card p-2">
          <TopBar title="Weekplanning" subtitle="Week 49" onBack={() => undefined} />
          <TopBar title="Vandaag" subtitle="di 2 december" />
        </div>
      </Section>

      <Section title="InputField">
        <div className="max-w-sm space-y-3">
          <InputField label="Standaard" placeholder="E-mailadres" state="standaard" />
          <InputField label="Focus" placeholder="E-mailadres" state="focus" />
          <InputField label="Controleren" placeholder="Twijfelgeval" state="controleren" />
        </div>
      </Section>

      <Section title="SchemaRow">
        <div className="max-w-md bg-card p-3">
          <SchemaRow role="kop" oefening="Oefening" volume="Volume" doel="Doel" rust="Rust" />
          <SchemaRow role="regel" oefening="300m" volume="4x" doel="42-43s" rust="5:00" />
          <SchemaRow role="resultaat" oefening="300m" volume="4x" doel="42-43s" resultaat="43,1s" />
        </div>
      </Section>

      <Section title="TabBarCoach">
        <div className="max-w-sm overflow-hidden rounded-lg">
          <TabBarCoach active={coachTab} onNavigate={setCoachTab} />
        </div>
      </Section>

      <Section title="TabBarAthlete">
        <div className="max-w-sm overflow-hidden rounded-lg">
          <TabBarAthlete active={athleteTab} onNavigate={setAthleteTab} />
        </div>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 font-heading text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}
