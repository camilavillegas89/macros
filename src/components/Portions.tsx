import { GROUPS, num, type GroupKey, type Portions } from '../lib'

/** Muestra solo los grupos con porciones, ej. "● Proteína 2" */
export function PortionChips({ p }: { p: Portions }) {
  const list = GROUPS.filter((g) => p[g.key] > 0)
  if (!list.length) return null
  return (
    <span className="chips">
      {list.map((g) => (
        <span key={g.key} className="chip">
          <span className={`dot ${g.key}`} />
          {g.one} {num(p[g.key])}
        </span>
      ))}
    </span>
  )
}

/** Fila de filtros por grupo */
export function GroupFilter({ value, onChange }: { value: GroupKey | null; onChange: (g: GroupKey | null) => void }) {
  return (
    <div className="filter-row" role="tablist">
      <button className={value === null ? 'active' : ''} onClick={() => onChange(null)}>Todos</button>
      {GROUPS.map((g) => (
        <button key={g.key} className={value === g.key ? 'active' : ''} onClick={() => onChange(g.key)}>
          <span className={`dot ${g.key}`} /> {g.label}
        </button>
      ))}
    </div>
  )
}

/** Control − número + */
export function Stepper({ value, onChange, step = 0.5 }: { value: string; onChange: (v: string) => void; step?: number }) {
  const n = parseFloat(value.replace(',', '.')) || 0
  const fix = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',')
  return (
    <div className="stepper">
      <button type="button" className="btn" onClick={() => onChange(fix(Math.max(step, n - step)))} aria-label="Menos">−</button>
      <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} />
      <button type="button" className="btn" onClick={() => onChange(fix(n + step))} aria-label="Más">+</button>
    </div>
  )
}
