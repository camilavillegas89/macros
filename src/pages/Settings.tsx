import { useState, type FormEvent } from 'react'
import { supabase } from '../supabase'
import { GROUPS, parseNum, zero, type GroupKey, type Goals } from '../lib'

export default function Settings({ goals, setGoals, email }: { goals: Goals; setGoals: (g: Goals) => void; email: string }) {
  const [vals, setVals] = useState<Record<GroupKey, string>>(
    Object.fromEntries(GROUPS.map((g) => [g.key, String(goals[g.key])])) as Record<GroupKey, string>,
  )
  const [status, setStatus] = useState<string | null>(null)

  async function save(e: FormEvent) {
    e.preventDefault()
    const g = zero()
    for (const x of GROUPS) g[x.key] = parseNum(vals[x.key])
    const { data: u } = await supabase.auth.getUser()
    const { error } = await supabase
      .from('goals')
      .upsert({ user_id: u.user!.id, ...g, updated_at: new Date().toISOString() })
    if (error) return setStatus('Error: ' + error.message)
    setGoals(g)
    setStatus('Metas guardadas')
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Metas diarias</h1>
      </header>
      <form className="card form" onSubmit={save}>
        <p className="muted small">Porciones por día. Pon 0 para libre consumo (sin meta).</p>
        <div className="goals-grid">
          {GROUPS.map((g) => (
            <label key={g.key}>
              <span><span className={`dot ${g.key}`} /> {g.label}</span>
              <input
                inputMode="decimal"
                value={vals[g.key]}
                onChange={(e) => setVals((v) => ({ ...v, [g.key]: e.target.value }))}
              />
            </label>
          ))}
        </div>
        {status && <p className={status.startsWith('Error') ? 'error' : 'ok'}>{status}</p>}
        <button className="btn primary">Guardar metas</button>
      </form>

      <section className="card">
        <p className="muted small">Sesión iniciada como {email}</p>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
      </section>
    </div>
  )
}
