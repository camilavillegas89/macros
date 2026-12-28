import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabase'
import { MACROS, addDays, entryMacros, kcal, num, shortDay, today, type Entry, type Goals, type Macros } from '../lib'
import { BarChart } from '../components/BarChart'

const RANGES = [7, 14, 30]

export default function History({ goals, openDay }: { goals: Goals; openDay: (d: string) => void }) {
  const [range, setRange] = useState(7)
  const [rows, setRows] = useState<Entry[] | null>(null)
  const [exDays, setExDays] = useState<Set<string>>(new Set())
  const end = today()
  const start = addDays(end, -(range - 1))

  useEffect(() => {
    setRows(null)
    Promise.all([
      supabase.from('entries').select('day, servings, protein, carbs, fat').gte('day', start).lte('day', end),
      supabase.from('exercises').select('day').gte('day', start).lte('day', end),
    ]).then(([e, x]) => {
      setRows(((e.data ?? []) as Entry[]).map((r) => ({ ...r, servings: +r.servings, protein: +r.protein, carbs: +r.carbs, fat: +r.fat })))
      setExDays(new Set(((x.data ?? []) as { day: string }[]).map((r) => r.day)))
    })
  }, [start, end])

  const days = useMemo(() => {
    const out: { day: string; m: Macros; logged: boolean }[] = []
    for (let i = 0; i < range; i++) out.push({ day: addDays(start, i), m: { protein: 0, carbs: 0, fat: 0 }, logged: false })
    const idx = new Map(out.map((d, i) => [d.day, i]))
    for (const r of rows ?? []) {
      const i = idx.get(r.day)
      if (i == null) continue
      const m = entryMacros(r)
      const d = out[i]
      d.logged = true
      d.m = { protein: d.m.protein + m.protein, carbs: d.m.carbs + m.carbs, fat: d.m.fat + m.fat }
    }
    return out
  }, [rows, range, start])

  const logged = days.filter((d) => d.logged)
  const avg = (k: keyof Macros) => (logged.length ? logged.reduce((a, d) => a + d.m[k], 0) / logged.length : 0)
  const avgK = logged.length ? logged.reduce((a, d) => a + kcal(d.m), 0) / logged.length : 0

  return (
    <div className="page">
      <header className="page-head">
        <h1>Historial</h1>
        <div className="segmented" role="tablist">
          {RANGES.map((r) => (
            <button key={r} className={r === range ? 'active' : ''} onClick={() => setRange(r)}>
              {r} días
            </button>
          ))}
        </div>
      </header>

      <section className="card stats">
        <div>
          <div className="stat-num">{num(avgK)}</div>
          <div className="muted small">kcal promedio</div>
        </div>
        {MACROS.map((m) => (
          <div key={m.key}>
            <div className="stat-num">{num(avg(m.key))}<span className="unit">g</span></div>
            <div className="muted small stat-label"><span className={`dot ${m.key}`} /> {m.key === 'carbs' ? 'Carbos' : m.label}</div>
          </div>
        ))}
        <p className="muted small full">
          Promedio de {logged.length} {logged.length === 1 ? 'día registrado' : 'días registrados'} ·{' '}
          {[...exDays].length} con ejercicio
        </p>
      </section>

      {rows === null ? (
        <p className="muted center small">Cargando…</p>
      ) : (
        <>
          <section className="card charts">
            {MACROS.map((m) => (
              <BarChart
                key={m.key}
                series={m.key}
                label={m.label}
                goal={goals[m.key]}
                data={days.map((d) => ({ day: d.day, value: d.m[m.key] }))}
              />
            ))}
            <p className="muted small"><span className="goal-key" /> Meta diaria</p>
          </section>

          <section className="card">
            <h2>Por día</h2>
            <table className="table">
              <thead>
                <tr><th>Día</th><th>kcal</th><th>P</th><th>C</th><th>G</th></tr>
              </thead>
              <tbody>
                {[...days].reverse().map((d) => (
                  <tr key={d.day} onClick={() => openDay(d.day)}>
                    <td>
                      {shortDay(d.day)}
                      {exDays.has(d.day) && <span className="ex-tag" title="Hubo ejercicio">ejercicio</span>}
                    </td>
                    <td>{d.logged ? num(kcal(d.m)) : '–'}</td>
                    <td>{d.logged ? num(d.m.protein) : '–'}</td>
                    <td>{d.logged ? num(d.m.carbs) : '–'}</td>
                    <td>{d.logged ? num(d.m.fat) : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small">Toca un día para verlo o editarlo.</p>
          </section>
        </>
      )}
    </div>
  )
}
