import { useEffect, useRef, useState } from 'react'
import { num, shortDay, type GroupKey } from '../lib'

type Point = { day: string; value: number }

/** Barras por día de un solo macro, con línea de meta y tooltip al tocar */
export function BarChart({
  data, goal, series, label, unit = 'g',
}: { data: Point[]; goal: number; series: GroupKey; label: string; unit?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(320)
  const [hover, setHover] = useState<number | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const h = 140
  const pad = { top: 10, right: 8, bottom: 22, left: 34 }
  const iw = w - pad.left - pad.right
  const ih = h - pad.top - pad.bottom
  const max = niceMax(Math.max(goal, ...data.map((d) => d.value), 1))
  const y = (v: number) => pad.top + ih - (v / max) * ih
  const slot = iw / data.length
  const gap = 2
  const bw = Math.max(2, Math.min(28, slot - gap))
  const r = Math.min(4, bw / 2)
  const ticks = [0, max / 2, max]
  const every = Math.ceil(data.length / 7)

  const pick = (clientX: number) => {
    const rect = ref.current!.getBoundingClientRect()
    const i = Math.floor((clientX - rect.left - pad.left) / slot)
    setHover(i >= 0 && i < data.length ? i : null)
  }

  const hv = hover != null ? data[hover] : null

  return (
    <figure className="chart" aria-label={`${label} por día`}>
      <figcaption>
        <span className={`dot ${series}`} /> {label}
        <span className="muted small"> · {goal > 0 ? `meta ${num(goal)} ${unit}` : 'libre consumo'}</span>
      </figcaption>
      <div
        ref={ref}
        className="chart-box"
        onPointerMove={(e) => pick(e.clientX)}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerLeave={() => setHover(null)}
      >
        <svg width={w} height={h} role="img">
          {ticks.map((t) => (
            <g key={t}>
              <line className="grid" x1={pad.left} x2={w - pad.right} y1={y(t)} y2={y(t)} />
              <text className="axis" x={pad.left - 6} y={y(t)} dy="0.32em" textAnchor="end">{num(t)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const x = pad.left + i * slot + (slot - bw) / 2
            const top = y(d.value)
            const bh = pad.top + ih - top
            return (
              <g key={d.day}>
                {d.value > 0 && (
                  <path
                    className={`bar ${series} ${hover != null && hover !== i ? 'dim' : ''}`}
                    d={roundedTop(x, top, bw, bh, Math.min(r, bh))}
                  />
                )}
                {i % every === 0 && (
                  <text className="axis" x={x + bw / 2} y={h - 6} textAnchor="middle">
                    {shortDay(d.day).replace('.', '')}
                  </text>
                )}
              </g>
            )
          })}
          {goal > 0 && (
            <line className="goal-line" x1={pad.left} x2={w - pad.right} y1={y(goal)} y2={y(goal)} />
          )}
        </svg>
        {hv && hover != null && (
          <div
            className="tooltip"
            style={{ left: Math.min(Math.max(pad.left + hover * slot + slot / 2, 60), w - 60), top: 0 }}
          >
            <div className="muted small">{shortDay(hv.day)}</div>
            <strong>{num(hv.value)} {unit}</strong>
            <div className="muted small">
              {goal > 0 ? `${Math.round((hv.value / goal) * 100)}% de la meta` : ''}
            </div>
          </div>
        )}
      </div>
    </figure>
  )
}

function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)))
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p
  return 10 * p
}

function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}
