import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { configured, supabase } from './supabase'
import { DEFAULT_GOALS, type Goals, today } from './lib'
import Auth from './pages/Auth'
import Today from './pages/Today'
import Foods from './pages/Foods'
import History from './pages/History'
import Settings from './pages/Settings'
import { Icon } from './components/Icon'

type Tab = 'today' | 'foods' | 'history' | 'settings'

const TABS: { id: Tab; label: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { id: 'today', label: 'Día', icon: 'day' },
  { id: 'foods', label: 'Alimentos', icon: 'foods' },
  { id: 'history', label: 'Historial', icon: 'chart' },
  { id: 'settings', label: 'Metas', icon: 'goal' },
]

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [tab, setTab] = useState<Tab>('today')
  const [day, setDay] = useState(today())
  const [goals, setGoals] = useState<Goals>(DEFAULT_GOALS)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    supabase
      .from('goals')
      .select('protein, carbs, fat')
      .maybeSingle()
      .then(({ data }) => {
        if (data) setGoals({ protein: +data.protein, carbs: +data.carbs, fat: +data.fat })
      })
  }, [session])

  if (!configured) {
    return (
      <main className="center-screen">
        <div className="card narrow">
          <h1>Falta configurar Supabase</h1>
          <p className="muted">
            Define <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> (ver README).
          </p>
        </div>
      </main>
    )
  }

  if (session === undefined) return <main className="center-screen muted">Cargando…</main>
  if (!session) return <Auth />

  return (
    <div className="app">
      <main className="content">
        {tab === 'today' && <Today day={day} setDay={setDay} goals={goals} />}
        {tab === 'foods' && <Foods />}
        {tab === 'history' && (
          <History
            goals={goals}
            openDay={(d) => {
              setDay(d)
              setTab('today')
            }}
          />
        )}
        {tab === 'settings' && <Settings goals={goals} setGoals={setGoals} email={session.user.email ?? ''} />}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'active' : ''}
            onClick={() => {
              if (t.id === 'today' && tab === 'today') setDay(today())
              setTab(t.id)
            }}
          >
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
