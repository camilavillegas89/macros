import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../supabase'
import { GROUPS, mainGroup, normPortions, parseNum, pickPortions, zero, type Food, type GroupKey } from '../lib'
import { GroupFilter, PortionChips } from '../components/Portions'
import { Sheet } from '../components/Sheet'
import { Icon } from '../components/Icon'

export default function Foods() {
  const [foods, setFoods] = useState<Food[] | null>(null)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<GroupKey | null>(null)
  const [editing, setEditing] = useState<Food | 'new' | null>(null)

  useEffect(() => {
    supabase
      .from('foods')
      .select('*')
      .order('name')
      .then(({ data }) => setFoods(((data ?? []) as Food[]).map((f) => normPortions(f))))
  }, [])

  const filtered = (foods ?? []).filter(
    (f) => f.name.toLowerCase().includes(q.trim().toLowerCase()) && (!group || f[group] > 0),
  )
  // Agrupa por grupo principal, en el orden de GROUPS
  const sections = GROUPS.map((g) => ({ ...g, items: filtered.filter((f) => mainGroup(f) === g.key) })).filter(
    (s) => s.items.length > 0,
  )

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
      <GroupFilter value={group} onChange={setGroup} />
      {foods === null ? (
        <p className="muted center small">Cargando…</p>
      ) : sections.length === 0 ? (
        <section className="card">
          <p className="muted center small">
            {foods.length === 0 ? 'Guarda aquí tus alimentos y a cuánto equivale 1 porción.' : 'Sin resultados.'}
          </p>
        </section>
      ) : (
        sections.map((s) => (
          <section key={s.key} className="card">
            <h2 className="section-title"><span className={`dot ${s.key}`} /> {s.label}</h2>
            <ul className="rows">
              {s.items.map((f) => (
                <li key={f.id}>
                  <button className="row-main" onClick={() => setEditing(f)}>
                    <span className="row-name">{f.name}</span>
                    <span className="muted small">1 porción = {f.serving}</span>
                    <PortionChips p={f} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {editing && (
        <Sheet title={editing === 'new' ? 'Nuevo alimento' : 'Editar alimento'} onClose={() => setEditing(null)}>
          <FoodForm
            food={editing === 'new' ? undefined : editing}
            initialGroup={group}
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
  food, initialName = '', initialGroup = null, onSaved, onCancel, onDeleted,
}: {
  food?: Food
  initialName?: string
  initialGroup?: GroupKey | null
  onSaved: (f: Food) => void
  onCancel: () => void
  onDeleted?: (id: string) => void
}) {
  const start = food ? pickPortions(food) : { ...zero(), [initialGroup ?? 'protein']: 1 }
  const [name, setName] = useState(food?.name ?? initialName.trim())
  const [serving, setServing] = useState(food?.serving ?? '')
  const [vals, setVals] = useState<Record<GroupKey, string>>(
    Object.fromEntries(GROUPS.map((g) => [g.key, start[g.key] ? String(start[g.key]) : ''])) as Record<GroupKey, string>,
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const portions = zero()
  for (const g of GROUPS) portions[g.key] = parseNum(vals[g.key])
  const empty = GROUPS.every((g) => portions[g.key] === 0)

  async function save(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const row = { name: name.trim(), serving: serving.trim() || '1 porción', ...portions }
    const res = food
      ? await supabase.from('foods').update(row).eq('id', food.id).select().single()
      : await supabase.from('foods').insert(row).select().single()
    setBusy(false)
    if (res.error) return setError(res.error.message)
    onSaved(normPortions(res.data as Food))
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
        1 porción equivale a
        <input placeholder="Ej. 30 g, 1 und., ½ taza" value={serving} onChange={(e) => setServing(e.target.value)} />
      </label>
      <fieldset className="fieldset">
        <legend>Cuenta como (porciones)</legend>
        <div className="grid3">
          {GROUPS.map((g) => (
            <label key={g.key}>
              <span><span className={`dot ${g.key}`} /> {g.label}</span>
              <input
                inputMode="decimal"
                placeholder="0"
                value={vals[g.key]}
                onChange={(e) => setVals((v) => ({ ...v, [g.key]: e.target.value }))}
              />
            </label>
          ))}
        </div>
        <p className="muted small">Ej. leguminosas: 1 proteína + 1 carbohidrato. Huevo entero: 1 proteína + 0,5 grasa.</p>
      </fieldset>
      {error && <p className="error">{error}</p>}
      <div className="actions">
        {food && onDeleted ? (
          <button type="button" className="btn danger" onClick={remove}>Borrar</button>
        ) : (
          <button type="button" className="btn" onClick={onCancel}>Cancelar</button>
        )}
        <button className="btn primary" disabled={busy || empty}>Guardar</button>
      </div>
    </form>
  )
}
