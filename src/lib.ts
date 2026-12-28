export type GroupKey = 'protein' | 'carbs' | 'fat' | 'fruit' | 'dairy' | 'veggies'

/** Porciones por grupo */
export type Portions = Record<GroupKey, number>

export const GROUPS: { key: GroupKey; label: string; one: string; short: string }[] = [
  { key: 'protein', label: 'Proteínas', one: 'Proteína', short: 'P' },
  { key: 'carbs', label: 'Carbohidratos', one: 'Carbohidrato', short: 'C' },
  { key: 'fat', label: 'Grasas', one: 'Grasa', short: 'G' },
  { key: 'fruit', label: 'Frutas', one: 'Fruta', short: 'F' },
  { key: 'dairy', label: 'Lácteos', one: 'Lácteo', short: 'L' },
  { key: 'veggies', label: 'Vegetales', one: 'Vegetal', short: 'V' },
]

export const GROUP_KEYS = GROUPS.map((g) => g.key)

export const zero = (): Portions => ({ protein: 0, carbs: 0, fat: 0, fruit: 0, dairy: 0, veggies: 0 })

export type Food = Portions & { id: string; name: string; serving: string }

export type Meal = 'desayuno' | 'almuerzo' | 'cena' | 'snack'

export const MEALS: { id: Meal; label: string }[] = [
  { id: 'desayuno', label: 'Desayuno' },
  { id: 'almuerzo', label: 'Almuerzo' },
  { id: 'cena', label: 'Cena' },
  { id: 'snack', label: 'Snacks' },
]

export type Entry = Portions & {
  id: string
  day: string
  meal: Meal
  food_id: string | null
  name: string
  serving: string
  servings: number
}

export type Exercise = { id: string; day: string; name: string; minutes: number | null; notes: string | null }

export type Goals = Portions

export const DEFAULT_GOALS: Goals = { protein: 13, carbs: 7, fat: 5, fruit: 1, dairy: 1, veggies: 0 }

/** Convierte los números que llegan de la base de datos */
export function normPortions<T extends Partial<Portions>>(r: T): T & Portions {
  const out = { ...r } as T & Portions
  for (const k of GROUP_KEYS) out[k] = Number(r[k] ?? 0)
  return out
}

export const entryPortions = (e: Entry): Portions => {
  const out = zero()
  for (const k of GROUP_KEYS) out[k] = e[k] * e.servings
  return out
}

export const sum = (list: Portions[]): Portions => {
  const out = zero()
  for (const p of list) for (const k of GROUP_KEYS) out[k] += p[k]
  return out
}

/** Grupo principal de un alimento (el de más porciones) */
export const mainGroup = (p: Portions): GroupKey =>
  GROUP_KEYS.reduce((best, k) => (p[k] > p[best] ? k : best), GROUP_KEYS[0])

/**
 * Gramos aproximados de macros por porción, según los valores estándar
 * de las listas de intercambio.
 */
const GRAMS: Record<GroupKey, { protein: number; carbs: number; fat: number }> = {
  protein: { protein: 7, carbs: 0, fat: 2 },
  carbs: { protein: 3, carbs: 15, fat: 1 },
  fat: { protein: 0, carbs: 0, fat: 5 },
  fruit: { protein: 0, carbs: 15, fat: 0 },
  dairy: { protein: 8, carbs: 12, fat: 1 },
  veggies: { protein: 2, carbs: 5, fat: 0 },
}

export const grams = (p: Portions) => {
  const out = { protein: 0, carbs: 0, fat: 0 }
  for (const k of GROUP_KEYS) {
    out.protein += p[k] * GRAMS[k].protein
    out.carbs += p[k] * GRAMS[k].carbs
    out.fat += p[k] * GRAMS[k].fat
  }
  return out
}

export const num = (n: number, d = 2) =>
  n.toLocaleString('es', { maximumFractionDigits: d, minimumFractionDigits: 0 })

export const porciones = (n: number) => `${num(n)} ${n === 1 ? 'porción' : 'porciones'}`

/** Fecha local en formato YYYY-MM-DD */
export const toDay = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export const fromDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (s: string, n: number) => {
  const d = fromDay(s)
  d.setDate(d.getDate() + n)
  return toDay(d)
}

export const today = () => toDay(new Date())

export const dayLabel = (s: string) => {
  const t = today()
  if (s === t) return 'Hoy'
  if (s === addDays(t, -1)) return 'Ayer'
  if (s === addDays(t, 1)) return 'Mañana'
  return fromDay(s).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'short' })
}

export const shortDay = (s: string) =>
  fromDay(s).toLocaleDateString('es', { day: 'numeric', month: 'short' })

/** Convierte texto del input a número (acepta coma decimal) */
export const parseNum = (v: string) => {
  const n = parseFloat(v.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : 0
}

/** Solo las porciones de un objeto (sin id, nombre, etc.) */
export const pickPortions = (p: Portions): Portions => {
  const out = zero()
  for (const k of GROUP_KEYS) out[k] = Number(p[k] ?? 0)
  return out
}
