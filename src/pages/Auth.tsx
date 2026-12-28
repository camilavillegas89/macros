import { useState, type FormEvent } from 'react'
import { supabase } from '../supabase'

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ type: 'error' | 'ok'; text: string } | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg({ type: 'error', text: traducir(error.message) })
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin + import.meta.env.BASE_URL },
      })
      if (error) setMsg({ type: 'error', text: traducir(error.message) })
      else if (!data.session)
        setMsg({ type: 'ok', text: 'Te enviamos un correo para confirmar tu cuenta. Después vuelve aquí e inicia sesión.' })
    }
    setBusy(false)
  }

  return (
    <main className="center-screen">
      <form className="card narrow auth" onSubmit={submit}>
        <h1>Macros</h1>
        <p className="muted">Proteínas, carbohidratos y grasas de cada día.</p>
        <label>
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {msg && <p className={msg.type === 'error' ? 'error' : 'ok'}>{msg.text}</p>}
        <button className="btn primary" disabled={busy}>
          {busy ? '…' : mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
        </button>
        <button
          type="button"
          className="btn link"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login')
            setMsg(null)
          }}
        >
          {mode === 'login' ? '¿No tienes cuenta? Crear una' : '¿Ya tienes cuenta? Inicia sesión'}
        </button>
      </form>
    </main>
  )
}

function traducir(m: string) {
  if (/invalid login credentials/i.test(m)) return 'Email o contraseña incorrectos.'
  if (/email not confirmed/i.test(m)) return 'Primero confirma tu email con el enlace que te enviamos.'
  if (/already registered/i.test(m)) return 'Ese email ya tiene cuenta. Inicia sesión.'
  if (/signups not allowed/i.test(m)) return 'El registro de cuentas nuevas está desactivado.'
  return m
}
