import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabase'
import {
  MEALS, addDays, dayLabel, entryMacros, kcal, num, parseNum, sum, today,
  type Entry, type Exercise, type Food, type Goals, type Meal,
} from '../lib'
import { MacroSummary } from '../components/MacroSummary'
import { Sheet } from '../components/Sheet'
import { Icon } from '../components/Icon'
import { FoodForm } from './Foods'

type Props = { day: string; setDay: (d: string) => void; goals: Goals }

export default function Today({ day, setDay, goals }: Props) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState<Meal | null>(null)
  const [editing, setEditing] = useState<Entry | null>(null)
  const [addingEx, setAddingEx] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [e, x] = await Promise.all([
      supabase.from('entries').select('*').eq('day', day).order('created_at'),
      supabase.from('exercises').select('*').eq('day', day).order('created_at'),
    ])
    if (e.error || x.error) setError((e.error ?? x.error)!.message)
    else {
      setError(null)
      setEntries((e.data as Entry[]).map(normEntry))
      setExercises(x.data as Exercise[])
    }
    setLoading(false)
  }, [day])

  useEffect(() => {
    load()
  }, [load])

  const totals = useMemo(() => sum(entries.map(entryMacros)), [entries])

  async function removeEntry(id: string) {
    setEntries((list) => list.filter((e) => e.id !== id))
    await supabase.from('entries').delete().eq('id', id)
  }

  async function removeExercise(id: string) {
    setExercises((list) => list.filter((e) => e.id !== id))
    await supabase.from('exercises').delete().eq('id', id)
  }

  return (
    <div className="page">
      <header className="day-nav">
        <button className="icon-btn" onClick={() => setDay(addDays(day, -1))} aria-label="Día anterior">
          <Icon name="left" />
        </button>
        <div className="day-title">
          <h1>{dayLabel(day)}</h1>
          {day !== today() && (
            <button className="btn link small" onClick={() => setDay(today())}>
              Volver a hoy
            </button>
          )}
        </div>
        <button className="icon-btn" onClick={() => setDay(addDays(day, 1))} aria-label="Día siguiente">
          <Icon name="right" />
        </button>
      </header>

      {error && <p className="error card">No se pudieron cargar los datos: {error}</p>}

      <MacroSummary totals={totals} goals={goals} />

      {MEALS.map((meal) => {
        const list = entries.filter((e) => e.meal === meal.id)
        const t = sum(list.map(entryMacros))
        return (
          <section key={meal.id} className="card meal">
            <header className="meal-head">
              <h2>{meal.label}</h2>
              {list.length > 0 && <span className="muted small">{num(kcal(t))} kcal</span>}
            </header>
            {list.length > 0 && (
              <ul className="rows">
                {list.map((e) => {
                  const m = entryMacros(e)
                  return (
                    <li key={e.id}>
                      <button className="row-main" onClick={() => setEditing(e)}>
                        <span className="row-name">{e.name}</span>
                        <span className="muted small">
                          {num(e.servings, 2)} × {e.serving || 'porción'} · {num(kcal(m))} kcal
                        </span>
                        <MacroChips m={m} />
                      </button>
                      <button className="icon-btn subtle" onClick={() => removeEntry(e.id)} aria-label={`Borrar ${e.name}`}>
                        <Icon name="trash" size={18} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            <button className="btn add" onClick={() => setAdding(meal.id)}>
              <Icon name="plus" size={18} /> Agregar
            </button>
          </section>
        )
      })}

      <section className="card meal">
        <header className="meal-head">
          <h2>Ejercicio</h2>
          {exercises.length > 0 && (
            <span className="muted small">
              {num(exercises.reduce((a, x) => a + (x.minutes ?? 0), 0))} min
            </span>
          )}
        </header>
        {exercises.length > 0 && (
          <ul className="rows">
            {exercises.map((x) => (
              <li key={x.id}>
                <div className="row-main">
                  <span className="row-name">{x.name}</span>
                  <span className="muted small">
                    {[x.minutes ? `${x.minutes} min` : null, x.notes].filter(Boolean).join(' · ')}
                  </span>
                </div>
                <button className="icon-btn subtle" onClick={() => removeExercise(x.id)} aria-label={`Borrar ${x.name}`}>
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <button className="btn add" onClick={() => setAddingEx(true)}>
          <Icon name="plus" size={18} /> Agregar ejercicio
        </button>
      </section>

      {loading && <p className="muted center small">Cargando…</p>}

      {adding && (
        <AddEntrySheet
          day={day}
          meal={adding}
          onClose={() => setAdding(null)}
          onAdded={(e) => setEntries((list) => [...list, e])}
        />
      )}
      {editing && (
        <EditEntrySheet
          entry={editing}
          onClose={() => setEditing(null)}
          onSaved={(e) => setEntries((list) => list.map((x) => (x.id === e.id ? e : x)))}
        />
      )}
      {addingEx && (
        <ExerciseSheet day={day} onClose={() => setAddingEx(false)} onAdded={(x) => setExercises((l) => [...l, x])} />
      )}
    </div>
  )
}

function normEntry(e: Entry): Entry {
  return { ...e, servings: +e.servings, protein: +e.protein, carbs: +e.carbs, fat: +e.fat }
}

export function MacroChips({ m }: { m: { protein: number; carbs: number; fat: number } }) {
  return (
    <span className="chips">
      <span className="chip"><span className="dot protein" />P {num(m.protein)}</span>
      <span className="chip"><span className="dot carbs" />C {num(m.carbs)}</span>
      <span className="chip"><span className="dot fat" />G {num(m.fat)}</span>
    </span>
  )
}

function AddEntrySheet({
  day, meal, onClose, onAdded,
}: { day: string; meal: Meal; onClose: () => void; onAdded: (e: Entry) => void }) {
  const [foods, setFoods] = useState<Food[] | null>(null)
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<Food | null>(null)
  const [servings, setServings] = useState('1')
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mealLabel = MEALS.find((m) => m.id === meal)!.label

  useEffect(() => {
    supabase
      .from('foods')
      .select('*')
      .order('name')
      .then(({ data }) =>
        setFoods(((data ?? []) as Food[]).map((f) => ({ ...f, protein: +f.protein, carbs: +f.carbs, fat: +f.fat }))),
      )
  }, [])

  const filtered = (foods ?? []).filter((f) => f.name.toLowerCase().includes(q.trim().toLowerCase()))

  async function add() {
    if (!picked) return
    setBusy(true)
    const row = {
      day, meal, food_id: picked.id, name: picked.name, serving: picked.serving,
      servings: parseNum(servings) || 1, protein: picked.protein, carbs: picked.carbs, fat: picked.fat,
    }
    const { data, error } = await supabase.from('entries').insert(row).select().single()
    setBusy(false)
    if (error) return setError(error.message)
    onAdded(normEntry(data as Entry))
    onClose()
  }

  if (creating) {
    return (
      <Sheet title="Nuevo alimento" onClose={onClose}>
        <FoodForm
          initialName={q}
          onCancel={() => setCreating(false)}
          onSaved={(f) => {
            setFoods((l) => [...(l ?? []), f])
            setPicked(f)
            setCreating(false)
          }}
        />
      </Sheet>
    )
  }

  if (picked) {
    const s = parseNum(servings)
    const m = { protein: picked.protein * s, carbs: picked.carbs * s, fat: picked.fat * s }
    return (
      <Sheet title={`${mealLabel}: ${picked.name}`} onClose={onClose}>
        <div className="form">
          <label>
            Porciones de {picked.serving}
            <div className="stepper">
              <button type="button" className="btn" onClick={() => setServings(String(Math.max(0.25, s - 0.5)))}>−</button>
              <input inputMode="decimal" value={servings} onChange={(e) => setServings(e.target.value)} />
              <button type="button" className="btn" onClick={() => setServings(String(s + 0.5))}>+</button>
            </div>
          </label>
          <div className="preview">
            <strong>{num(kcal(m))} kcal</strong>
            <MacroChips m={m} />
          </div>
          {error && <p className="error">{error}</p>}
          <div className="actions">
            <button className="btn" onClick={() => setPicked(null)}>Atrás</button>
            <button className="btn primary" disabled={busy || s <= 0} onClick={add}>Agregar</button>
          </div>
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet title={`Agregar a ${mealLabel.toLowerCase()}`} onClose={onClose}>
      <div className="search">
        <Icon name="search" size={18} />
        <input placeholder="Buscar en mis alimentos" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      </div>
      <button className="btn add" onClick={() => setCreating(true)}>
        <Icon name="plus" size={18} /> Crear alimento nuevo{q.trim() ? `: “${q.trim()}”` : ''}
      </button>
      {foods === null ? (
        <p className="muted center small">Cargando…</p>
      ) : filtered.length === 0 ? (
        <p className="muted center small">
          {foods.length === 0 ? 'Aún no tienes alimentos guardados. Crea el primero.' : 'Sin resultados.'}
        </p>
      ) : (
        <ul className="rows">
          {filtered.map((f) => (
            <li key={f.id}>
              <button className="row-main" onClick={() => setPicked(f)}>
                <span className="row-name">{f.name}</span>
                <span className="muted small">{f.serving} · {num(kcal(f))} kcal</span>
                <MacroChips m={f} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}

function EditEntrySheet({ entry, onClose, onSaved }: { entry: Entry; onClose: () => void; onSaved: (e: Entry) => void }) {
  const [servings, setServings] = useState(String(entry.servings))
  const [meal, setMeal] = useState<Meal>(entry.meal)
  const [error, setError] = useState<string | null>(null)
  const s = parseNum(servings)
  const m = { protein: entry.protein * s, carbs: entry.carbs * s, fat: entry.fat * s }

  async function save() {
    const { data, error } = await supabase
      .from('entries').update({ servings: s, meal }).eq('id', entry.id).select().single()
    if (error) return setError(error.message)
    onSaved(normEntry(data as Entry))
    onClose()
  }

  return (
    <Sheet title={entry.name} onClose={onClose}>
      <div className="form">
        <label>
          Porciones de {entry.serving || 'porción'}
          <div className="stepper">
            <button type="button" className="btn" onClick={() => setServings(String(Math.max(0.25, s - 0.5)))}>−</button>
            <input inputMode="decimal" value={servings} onChange={(e) => setServings(e.target.value)} />
            <button type="button" className="btn" onClick={() => setServings(String(s + 0.5))}>+</button>
          </div>
        </label>
        <label>
          Comida
          <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
            {MEALS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </label>
        <div className="preview">
          <strong>{num(kcal(m))} kcal</strong>
          <MacroChips m={m} />
        </div>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primary" disabled={s <= 0} onClick={save}>Guardar</button>
        </div>
      </div>
    </Sheet>
  )
}

function ExerciseSheet({ day, onClose, onAdded }: { day: string; onClose: () => void; onAdded: (x: Exercise) => void }) {
  const [name, setName] = useState('')
  const [minutes, setMinutes] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const row = { day, name: name.trim(), minutes: minutes ? Math.round(parseNum(minutes)) : null, notes: notes.trim() || null }
    const { data, error } = await supabase.from('exercises').insert(row).select().single()
    if (error) return setError(error.message)
    onAdded(data as Exercise)
    onClose()
  }

  return (
    <Sheet title="Agregar ejercicio" onClose={onClose}>
      <form className="form" onSubmit={save}>
        <label>
          Ejercicio
          <input required placeholder="Ej. Pesas, correr, yoga" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <label>
          Minutos (opcional)
          <input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </label>
        <label>
          Notas (opcional)
          <textarea rows={3} placeholder="Ej. Pierna: sentadilla 4×10" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn primary">Guardar</button>
        </div>
      </form>
    </Sheet>
  )
}
