export type Macros = { protein: number; carbs: number; fat: number }

export type Food = Macros & { id: string; name: string; serving: string }

export type Meal = 'desayuno' | 'almuerzo' | 'cena' | 'snack'

export const MEALS: { id: Meal; label: string }[] = [
  { id: 'desayuno', label: 'Desayuno' },
  { id: 'almuerzo', label: 'Almuerzo' },
  { id: 'cena', label: 'Cena' },
  { id: 'snack', label: 'Snacks' },
]

export type Entry = Macros & {
  id: string
  day: string
  meal: Meal
  food_id: string | null
  name: string
  serving: string
  servings: number
}

export type Exercise = { id: string; day: string; name: string; minutes: number | null; notes: string | null }

export type Goals = Macros

export const DEFAULT_GOALS: Goals = { protein: 120, carbs: 200, fat: 60 }

export const MACROS: { key: keyof Macros; label: string; short: string }[] = [
  { key: 'protein', label: 'Proteína', short: 'P' },
  { key: 'carbs', label: 'Carbohidratos', short: 'C' },
  { key: 'fat', label: 'Grasa', short: 'G' },
]

/** kcal a partir de macros: 4 / 4 / 9 por gramo */
export const kcal = (m: Macros) => m.protein * 4 + m.carbs * 4 + m.fat * 9

export const entryMacros = (e: Entry): Macros => ({
  protein: e.protein * e.servings,
  carbs: e.carbs * e.servings,
  fat: e.fat * e.servings,
})

export const sum = (list: Macros[]): Macros =>
  list.reduce(
    (a, m) => ({ protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat }),
    { protein: 0, carbs: 0, fat: 0 },
  )

export const num = (n: number, d = 0) =>
  n.toLocaleString('es', { maximumFractionDigits: d, minimumFractionDigits: 0 })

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
