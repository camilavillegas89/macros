import { MACROS, kcal, num, type Goals, type Macros } from '../lib'

/** Resumen del día: calorías + una barra por macro contra su meta */
export function MacroSummary({ totals, goals }: { totals: Macros; goals: Goals }) {
  const eaten = kcal(totals)
  const target = kcal(goals)
  const left = target - eaten
  return (
    <section className="card summary">
      <div className="kcal-row">
        <div>
          <div className="kcal-big">{num(eaten)}</div>
          <div className="muted small">de {num(target)} kcal</div>
        </div>
        <div className="kcal-left">
          <div className="kcal-left-num">{num(Math.abs(left))}</div>
          <div className="muted small">{left >= 0 ? 'kcal restantes' : 'kcal de más'}</div>
        </div>
      </div>
      <div className="meters">
        {MACROS.map((m) => {
          const v = totals[m.key]
          const g = goals[m.key]
          const pct = g > 0 ? Math.min(v / g, 1) : 0
          const over = g > 0 && v > g
          return (
            <div key={m.key} className="meter">
              <div className="meter-label">
                <span className={`dot ${m.key}`} />
                <span>{m.label}</span>
                <span className="meter-val">
                  <strong>{num(v)}</strong> / {num(g)} g
                </span>
              </div>
              <div
                className="meter-track"
                role="meter"
                aria-label={m.label}
                aria-valuemin={0}
                aria-valuemax={g}
                aria-valuenow={Math.round(v)}
              >
                <div className={`meter-fill ${m.key}`} style={{ width: `${pct * 100}%` }} />
              </div>
              <div className="muted small">
                {over ? `${num(v - g)} g por encima de la meta` : `Faltan ${num(g - v)} g`}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
