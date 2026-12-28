import { useState, type FormEvent } from 'react'
import { supabase } from '../supabase'
import { kcal, num, parseNum, type Goals } from '../lib'

export default function Settings({ goals, setGoals, email }: { goals: Goals; setGoals: (g: Goals) => void; email: string }) {
  const [protein, setProtein] = useState(String(goals.protein))
  const [carbs, setCarbs] = useState(String(goals.carbs))
  const [fat, setFat] = useState(String(goals.fat))
  const [status, setStatus] = useState<string | null>(null)

  const g = { protein: parseNum(protein), carbs: parseNum(carbs), fat: parseNum(fat) }
  const total = kcal(g)
  const pct = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0)

  async function save(e: FormEvent) {
    e.preventDefault()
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
        <label>
          <span><span className="dot protein" /> Proteína (g)</span>
          <input inputMode="decimal" value={protein} onChange={(e) => setProtein(e.target.value)} />
        </label>
        <label>
          <span><span className="dot carbs" /> Carbohidratos (g)</span>
          <input inputMode="decimal" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
        </label>
        <label>
          <span><span className="dot fat" /> Grasa (g)</span>
          <input inputMode="decimal" value={fat} onChange={(e) => setFat(e.target.value)} />
        </label>
        <div className="preview">
          <strong>{num(total)} kcal al día</strong>
          <span className="muted small">
            P {pct(g.protein * 4)}% · C {pct(g.carbs * 4)}% · G {pct(g.fat * 9)}%
          </span>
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
