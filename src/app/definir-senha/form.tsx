'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Submit } from '@/components/client'
import { Icon } from '@/components/Icon'
import { sbBrowser } from '@/lib/supabase/client'
import { definirSenha } from './actions'

export function SenhaForm() {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const r: [boolean, string][] = [
    [a.length >= 8, 'Pelo menos 8 caracteres'],
    [/[A-Z]/.test(a), 'Uma letra maiúscula'],
    [/\d/.test(a), 'Um número'],
    [!!a && a === b, 'As duas senhas são iguais'],
  ]
  return (
    <form action={definirSenha} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="f">
        <label htmlFor="senha">Nova senha</label>
        <input id="senha" name="senha" type="password" autoComplete="new-password" className="in-t" value={a} onChange={(e) => setA(e.target.value)} />
      </div>
      <div className="f">
        <label htmlFor="confirmar">Confirmar senha</label>
        <input id="confirmar" name="confirmar" type="password" autoComplete="new-password" className="in-t" value={b} onChange={(e) => setB(e.target.value)} />
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6, fontSize: 14 }}>
        {r.map(([ok, t]) => (
          <li key={t} className="row" style={{ gap: 8, color: ok ? 'var(--ok)' : 'var(--soft)' }}>
            <Icon n={ok ? 'ok' : 'clock'} s={16} />
            {t}
          </li>
        ))}
      </ul>
      <Submit className="btn dark" style={{ height: 48 }} disabled={!r.every((x) => x[0])}>
        Salvar senha e entrar
      </Submit>
    </form>
  )
}

/** Links de convite no formato #access_token=… (padrão do Supabase) */
export function HashSession() {
  const router = useRouter()
  const [state, setState] = useState<'lendo' | 'sem'>('lendo')
  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.slice(1))
    const access_token = h.get('access_token')
    const refresh_token = h.get('refresh_token')
    if (!access_token || !refresh_token) {
      setState('sem')
      return
    }
    sbBrowser()
      .auth.setSession({ access_token, refresh_token })
      .then(({ error }) => {
        history.replaceState(null, '', window.location.pathname)
        if (error) setState('sem')
        else router.refresh()
      })
  }, [router])
  return state === 'lendo' ? (
    <p className="mut">Validando o link…</p>
  ) : (
    <>
      <h2 style={{ fontSize: 26 }}>Link inválido ou expirado</h2>
      <p className="mut">Peça um novo convite à organização ou use &quot;Esqueci minha senha&quot; na tela de login.</p>
      <a className="btn" href="/login">Ir para o login</a>
    </>
  )
}
