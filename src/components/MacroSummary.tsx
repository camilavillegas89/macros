import { GROUPS, grams, num, type Goals, type Portions } from '../lib'

/** Resumen del día: porciones por grupo contra la meta */
export function PortionSummary({ totals, goals }: { totals: Portions; goals: Goals }) {
  const g = grams(totals)
  return (
    <section className="card summary">
      <div className="meters">
        {GROUPS.map((grp) => {
          const v = totals[grp.key]
          const goal = goals[grp.key]
          const free = goal <= 0
          const pct = free ? 0 : Math.min(v / goal, 1)
          const diff = goal - v
          return (
            <div key={grp.key} className="meter">
              <div className="meter-label">
                <span className={`dot ${grp.key}`} />
                <span>{grp.label}</span>
                <span className="meter-val">
                  <strong>{num(v)}</strong>
                  {free ? ' · libre' : ` / ${num(goal)}`}
                </span>
              </div>
              {!free && (
                <div
                  className="meter-track"
                  role="meter"
                  aria-label={grp.label}
                  aria-valuemin={0}
                  aria-valuemax={goal}
                  aria-valuenow={v}
                >
                  <div className={`meter-fill ${grp.key}`} style={{ width: `${pct * 100}%` }} />
                </div>
              )}
              {!free && (
                <div className="muted small">
                  {diff > 0 ? `Faltan ${num(diff)}` : diff < 0 ? `${num(-diff)} de más` : 'Meta cumplida'}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <p className="muted small grams">
        Aprox. {num(g.protein, 0)} g proteína · {num(g.carbs, 0)} g carbohidratos · {num(g.fat, 0)} g grasa
      </p>
    </section>
  )
}
