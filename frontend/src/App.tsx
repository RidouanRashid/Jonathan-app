import { Routes, Route } from 'react-router-dom'
import { ComponentsPage } from './dev/ComponentsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/dev/components" element={<ComponentsPage />} />
      <Route path="*" element={<Placeholder />} />
    </Routes>
  )
}

function Placeholder() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg font-sans text-ink">
      <p>Coach Atleet — fase 0 opzet. Schermen volgen in fase 1.</p>
    </div>
  )
}
