'use client'
import { useEffect, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'

/** Botão de envio que se desativa durante o envio */
export function Submit({ children, className = 'btn pri', pending = 'Salvando…', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { pending?: string }) {
  const { pending: p } = useFormStatus()
  return (
    <button type="submit" className={className} disabled={p || rest.disabled} {...rest}>
      {p ? pending : children}
    </button>
  )
}

/** Botão de ação crítica: pede confirmação no segundo clique */
export function Confirm({ children, label = 'Confirmar?', className = 'btn sm' }: { children: React.ReactNode; label?: string; className?: string }) {
  const [armed, setArmed] = useState(false)
  const { pending } = useFormStatus()
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])
  return armed ? (
    <button type="submit" className={className.replace('btn ', 'btn dan ')} disabled={pending}>
      {pending ? 'Aguarde…' : label}
    </button>
  ) : (
    <button type="button" className={className} onClick={() => setArmed(true)}>
      {children}
    </button>
  )
}

/** Aviso temporário a partir de ?ok= ou ?erro= */
export function Flash() {
  const sp = useSearchParams()
  const router = useRouter()
  const path = usePathname()
  const ok = sp.get('ok')
  const erro = sp.get('erro')
  const [show, setShow] = useState(true)
  useEffect(() => {
    setShow(true)
    if (!ok && !erro) return
    const t = setTimeout(() => {
      setShow(false)
      const q = new URLSearchParams(sp.toString())
      q.delete('ok')
      q.delete('erro')
      router.replace(path + (q.toString() ? '?' + q : ''), { scroll: false })
    }, erro ? 7000 : 3500)
    return () => clearTimeout(t)
  }, [ok, erro]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!show || (!ok && !erro)) return null
  return (
    <div className={`toast ${erro ? 'erro' : ''}`} role="status">
      {erro ?? ok}
    </div>
  )
}

/** Abre/fecha menus laterais (mobile) e recolhe a barra da Gestão (desktop) */
export function NavToggle({ target, mode, label, children, className = 'btn ic burger' }: { target: string; mode: 'mob' | 'col'; label: string; children: React.ReactNode; className?: string }) {
  useEffect(() => {
    if (mode === 'col' && localStorage.getItem('caex_col') === '1') document.querySelector(target)?.classList.add('col')
  }, [mode, target])
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onClick={() => {
        const el = document.querySelector(target)
        if (!el) return
        el.classList.toggle(mode)
        if (mode === 'col') localStorage.setItem('caex_col', el.classList.contains('col') ? '1' : '0')
      }}
    >
      {children}
    </button>
  )
}

/** Fecha o menu mobile ao trocar de página */
export function CloseOnNav({ target }: { target: string }) {
  const path = usePathname()
  useEffect(() => {
    document.querySelector(target)?.classList.remove('mob')
  }, [path, target])
  return null
}

/** Select que navega ao mudar */
export function NavSelect({ options, value, base, label, style, className = 'in-t' }: { options: [string, string][]; value: string; base: string; label: string; style?: React.CSSProperties; className?: string }) {
  const router = useRouter()
  return (
    <select aria-label={label} className={className} style={style} value={value} onChange={(e) => router.push(base + encodeURIComponent(e.target.value))}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  )
}

/** Busca que atualiza ?q= */
export function SearchBox({ placeholder, param = 'q' }: { placeholder: string; param?: string }) {
  const sp = useSearchParams()
  const router = useRouter()
  const path = usePathname()
  const [v, setV] = useState(sp.get(param) ?? '')
  useEffect(() => {
    const t = setTimeout(() => {
      const q = new URLSearchParams(sp.toString())
      if (v) q.set(param, v)
      else q.delete(param)
      if (q.toString() !== sp.toString()) router.replace(path + (q.toString() ? '?' + q : ''), { scroll: false })
    }, 300)
    return () => clearTimeout(t)
  }, [v]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input type="search" className="in-t" aria-label={placeholder} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} style={{ height: 40, fontSize: 14 }} />
  )
}

/** Mostra o campo de senha provisória só quando a opção está marcada */
export function AccessModeFields({ name = 'modo', defaultMode = 'convite', allowLater = true }: { name?: string; defaultMode?: string; allowLater?: boolean }) {
  const [m, setM] = useState(defaultMode)
  const opts: [string, string, string][] = [
    ['convite', 'Enviar convite por e-mail', 'A pessoa recebe um link e cria a própria senha.'],
    ['senha', 'Cadastrar com senha provisória', 'Você define a senha e a repassa. Ela troca no primeiro acesso.'],
  ]
  if (allowLater) opts.push(['depois', 'Liberar o acesso depois', 'O contato fica cadastrado, sem acesso por enquanto.'])
  return (
    <div className="f">
      <span className="lbl">Acesso ao portal</span>
      <div style={{ display: 'grid', gap: 8 }}>
        {opts.map(([k, t, d]) => (
          <label key={k} className="opt">
            <input type="radio" name={name} value={k} checked={m === k} onChange={() => setM(k)} />
            <span>
              <b style={{ fontWeight: 600 }}>{t}</b>
              <br />
              <span className="sm mut">{d}</span>
            </span>
          </label>
        ))}
      </div>
      {m === 'senha' && (
        <div className="f" style={{ marginTop: 6 }}>
          <label htmlFor={`${name}-senha`}>Senha provisória</label>
          <input id={`${name}-senha`} name="senha" type="text" className="in-t" minLength={8} required autoComplete="off" placeholder="Mínimo de 8 caracteres" />
          <small>Mínimo de 8 caracteres, com letra maiúscula e número.</small>
        </div>
      )}
    </div>
  )
}
