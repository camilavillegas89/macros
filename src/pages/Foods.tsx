import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../supabase'
import { kcal, num, parseNum, type Food } from '../lib'
import { Sheet } from '../components/Sheet'
import { Icon } from '../components/Icon'
import { MacroChips } from './Today'

const normFood = (f: Food): Food => ({ ...f, protein: +f.protein, carbs: +f.carbs, fat: +f.fat })

export default function Foods() {
  const [foods, setFoods] = useState<Food[] | null>(null)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Food | 'new' | null>(null)

  useEffect(() => {
    supabase
      .from('foods')
      .select('*')
      .order('name')
      .then(({ data }) => setFoods(((data ?? []) as Food[]).map(normFood)))
  }, [])

  const filtered = (foods ?? []).filter((f) => f.name.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div className="page">
      <header className="page-head">
        <h1>Mis alimentos</h1>
        <button className="btn primary small" onClick={() => setEditing('new')}>
          <Icon name="plus" size={18} /> Nuevo
        </button>
      </header>
      <div className="search card">
        <Icon name="search" size={18} />
        <input placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <section className="card">
        {foods === null ? (
          <p className="muted center small">Cargando…</p>
        ) : filtered.length === 0 ? (
          <p className="muted center small">
            {foods.length === 0
              ? 'Guarda aquí los alimentos que comes seguido, con sus macros por porción.'
              : 'Sin resultados.'}
          </p>
        ) : (
          <ul className="rows">
            {filtered.map((f) => (
              <li key={f.id}>
                <button className="row-main" onClick={() => setEditing(f)}>
                  <span className="row-name">{f.name}</span>
                  <span className="muted small">{f.serving} · {num(kcal(f))} kcal</span>
                  <MacroChips m={f} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editing && (
        <Sheet title={editing === 'new' ? 'Nuevo alimento' : 'Editar alimento'} onClose={() => setEditing(null)}>
          <FoodForm
            food={editing === 'new' ? undefined : editing}
            onCancel={() => setEditing(null)}
            onSaved={(f) => {
              setFoods((l) => {
                const list = l ?? []
                const next = list.some((x) => x.id === f.id) ? list.map((x) => (x.id === f.id ? f : x)) : [...list, f]
                return next.sort((a, b) => a.name.localeCompare(b.name, 'es'))
              })
              setEditing(null)
            }}
            onDeleted={(id) => {
              setFoods((l) => (l ?? []).filter((x) => x.id !== id))
              setEditing(null)
            }}
          />
        </Sheet>
      )}
    </div>
  )
}

export function FoodForm({
  food, initialName = '', onSaved, onCancel, onDeleted,
}: {
  food?: Food
  initialName?: string
  onSaved: (f: Food) => void
  onCancel: () => void
  onDeleted?: (id: string) => void
}) {
  const [name, setName] = useState(food?.name ?? initialName.trim())
  const [serving, setServing] = useState(food?.serving ?? '100 g')
  const [protein, setProtein] = useState(food ? String(food.protein) : '')
  const [carbs, setCarbs] = useState(food ? String(food.carbs) : '')
  const [fat, setFat] = useState(food ? String(food.fat) : '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const m = { protein: parseNum(protein), carbs: parseNum(carbs), fat: parseNum(fat) }

  async function save(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const row = { name: name.trim(), serving: serving.trim() || 'porción', ...m }
    const res = food
      ? await supabase.from('foods').update(row).eq('id', food.id).select().single()
      : await supabase.from('foods').insert(row).select().single()
    setBusy(false)
    if (res.error) return setError(res.error.message)
    onSaved(normFood(res.data as Food))
  }

  async function remove() {
    if (!food || !confirm(`¿Borrar “${food.name}”? Lo que ya registraste se conserva.`)) return
    const { error } = await supabase.from('foods').delete().eq('id', food.id)
    if (error) return setError(error.message)
    onDeleted?.(food.id)
  }

  return (
    <form className="form" onSubmit={save}>
      <label>
        Nombre
        <input required placeholder="Ej. Pechuga de pollo" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Porción
        <input placeholder="Ej. 100 g, 1 huevo, 1 taza" value={serving} onChange={(e) => setServing(e.target.value)} />
      </label>
      <div className="grid3">
        <label>
          <span><span className="dot protein" /> Proteína (g)</span>
          <input inputMode="decimal" value={protein} onChange={(e) => setProtein(e.target.value)} placeholder="0" />
        </label>
        <label>
          <span><span className="dot carbs" /> Carbos (g)</span>
          <input inputMode="decimal" value={carbs} onChange={(e) => setCarbs(e.target.value)} placeholder="0" />
        </label>
        <label>
          <span><span className="dot fat" /> Grasa (g)</span>
          <input inputMode="decimal" value={fat} onChange={(e) => setFat(e.target.value)} placeholder="0" />
        </label>
      </div>
      <p className="muted small">Por porción: <strong>{num(kcal(m))} kcal</strong> (4 kcal/g proteína y carbos, 9 kcal/g grasa)</p>
      {error && <p className="error">{error}</p>}
      <div className="actions">
        {food && onDeleted ? (
          <button type="button" className="btn danger" onClick={remove}>Borrar</button>
        ) : (
          <button type="button" className="btn" onClick={onCancel}>Cancelar</button>
        )}
        <button className="btn primary" disabled={busy}>Guardar</button>
      </div>
    </form>
  )
}
