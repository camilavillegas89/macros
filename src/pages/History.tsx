import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabase'
import { GROUPS, addDays, entryPortions, grams, normPortions, num, shortDay, sum, today, zero, type Entry, type Goals, type Portions } from '../lib'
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
      supabase.from('entries').select('*').gte('day', start).lte('day', end),
      supabase.from('exercises').select('day').gte('day', start).lte('day', end),
    ]).then(([e, x]) => {
      setRows(((e.data ?? []) as Entry[]).map((r) => ({ ...normPortions(r), servings: Number(r.servings) })))
      setExDays(new Set(((x.data ?? []) as { day: string }[]).map((r) => r.day)))
    })
  }, [start, end])

  const days = useMemo(() => {
    const out: { day: string; p: Portions; logged: boolean }[] = []
    for (let i = 0; i < range; i++) out.push({ day: addDays(start, i), p: zero(), logged: false })
    const idx = new Map(out.map((d, i) => [d.day, i]))
    for (const r of rows ?? []) {
      const i = idx.get(r.day)
      if (i == null) continue
      out[i].logged = true
      out[i].p = sum([out[i].p, entryPortions(r)])
    }
    return out
  }, [rows, range, start])

  const logged = days.filter((d) => d.logged)
  const avg = sum(logged.map((d) => d.p))
  for (const g of GROUPS) avg[g.key] = logged.length ? avg[g.key] / logged.length : 0
  const avgG = grams(avg)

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
        {GROUPS.map((g) => (
          <div key={g.key}>
            <div className="stat-num">
              {num(avg[g.key])}
              {goals[g.key] > 0 && <span className="unit"> / {num(goals[g.key])}</span>}
            </div>
            <div className="muted small stat-label"><span className={`dot ${g.key}`} /> {g.label}</div>
          </div>
        ))}
        <p className="muted small full">
          Porciones promedio en {logged.length} {logged.length === 1 ? 'día registrado' : 'días registrados'} ·{' '}
          {exDays.size} con ejercicio
          <br />
          Aprox. {num(avgG.protein, 0)} g proteína · {num(avgG.carbs, 0)} g carbohidratos · {num(avgG.fat, 0)} g grasa al día
        </p>
      </section>

      {rows === null ? (
        <p className="muted center small">Cargando…</p>
      ) : (
        <>
          <section className="card charts">
            {GROUPS.map((g) => (
              <BarChart
                key={g.key}
                series={g.key}
                label={g.label}
                goal={goals[g.key]}
                unit="porc."
                data={days.map((d) => ({ day: d.day, value: d.p[g.key] }))}
              />
            ))}
            <p className="muted small"><span className="goal-key" /> Meta diaria</p>
          </section>

          <section className="card">
            <h2>Por día</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>Día</th>
                  {GROUPS.map((g) => <th key={g.key} title={g.label}>{g.short}</th>)}
                </tr>
              </thead>
              <tbody>
                {[...days].reverse().map((d) => (
                  <tr key={d.day} onClick={() => openDay(d.day)}>
                    <td>
                      {shortDay(d.day)}
                      {exDays.has(d.day) && <span className="ex-tag" title="Hubo ejercicio">ejerc.</span>}
                    </td>
                    {GROUPS.map((g) => <td key={g.key}>{d.logged ? num(d.p[g.key]) : '–'}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small">
              {GROUPS.map((g) => `${g.short} = ${g.label}`).join(' · ')}. Toca un día para verlo o editarlo.
            </p>
          </section>
        </>
      )}
    </div>
  )
}
