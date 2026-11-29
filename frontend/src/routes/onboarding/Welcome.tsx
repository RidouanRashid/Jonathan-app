import { useNavigate } from 'react-router-dom'

// Figma 1.1 "Welkom – rol kiezen" (node 9:195).
export function Welcome() {
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen flex-col bg-ink px-6 pt-16 text-white">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent font-heading text-sm font-bold">
          CA
        </div>
        <span className="font-heading text-lg font-semibold">Coach Atleet</span>
      </div>

      <p className="mt-10 text-xs font-semibold tracking-widest text-on-dark-muted">
        ATLETIEK · SPRINT · KRACHT
      </p>
      <h1 className="mt-2 font-heading text-3xl font-bold leading-tight">
        Plan vooraf.
        <br />
        Evalueer achteraf.
      </h1>
      <p className="mt-2 text-sm text-on-dark-muted">Kies hoe je de app gebruikt.</p>

      <div className="mt-10 flex flex-col gap-4">
        <button
          type="button"
          onClick={() => navigate('/registreren', { state: { role: 'athlete' } })}
          className="flex items-center gap-3 rounded-2xl border border-accent bg-white/5 p-5 text-left"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-text">
            🏃
          </div>
          <div>
            <p className="font-heading text-lg font-bold">Ik ben atleet</p>
            <p className="mt-1 text-sm text-on-dark-muted">
              Bekijk je schema vooraf, rond je training af en meld klachten.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/registreren', { state: { role: 'coach' } })}
          className="flex items-center gap-3 rounded-2xl bg-ink-3 p-5 text-left"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink-2 text-white">
            ⏱
          </div>
          <div>
            <p className="font-heading text-lg font-bold">Ik ben coach</p>
            <p className="mt-1 text-sm text-on-dark-muted">Plan of upload schema's en volg je atleten op.</p>
          </div>
        </button>
      </div>

      <p className="mt-8 text-center text-sm text-on-dark-muted">
        Al een account?{' '}
        <button type="button" onClick={() => navigate('/inloggen')} className="font-semibold text-white underline">
          Inloggen
        </button>
      </p>
    </div>
  )
}
