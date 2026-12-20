import type { ReactNode } from 'react'
import Link from 'next/link'
import { Icon } from './Icon'
import type { Tone } from '@/lib/labels'

export const Chip = ({ t }: { t: [string, Tone] | undefined }) => (t ? <span className={`chip ${t[1]}`}>{t[0]}</span> : null)

export function PageHead({ crumbs, title, desc, actions }: { crumbs: [string, string?][]; title: ReactNode; desc?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="ph">
      <div>
        <nav className="crumb" aria-label="Breadcrumb">
          {crumbs.map(([t, h], i) =>
            h ? (
              <span key={i}>
                <Link href={h}>{t}</Link> /{' '}
              </span>
            ) : (
              <span key={i} style={{ color: 'var(--ink)' }}>
                {t}
              </span>
            ),
          )}
        </nav>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </div>
  )
}

export function Empty({ icon = 'ok', title, text, children }: { icon?: string; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="ico">
        <Icon n={icon} s={24} />
      </div>
      <h3 style={{ fontSize: 16 }}>{title}</h3>
      {text && <p className="sm mut" style={{ margin: 0, maxWidth: 420 }}>{text}</p>}
      {children}
    </div>
  )
}

export function Tabs({ items, current }: { items: [string, string, string][]; current: string }) {
  return (
    <div className="tabs" role="navigation" aria-label="Abas">
      {items.map(([k, l, h]) => (
        <Link key={k} href={h} aria-current={current === k ? 'page' : undefined}>
          {l}
        </Link>
      ))}
    </div>
  )
}

export function Bar({ pct }: { pct: number }) {
  return (
    <div className="row" style={{ flexWrap: 'nowrap', gap: 10 }}>
      <div className="bar">
        <i style={{ width: `${pct}%` }} />
      </div>
      <span className="sm" style={{ width: 36 }}>{pct}%</span>
    </div>
  )
}

export const NoPerm = () => (
  <div className="card">
    <Empty icon="lock" title="Sem permissão para este módulo" text="O seu perfil não tem acesso. O bloqueio também vale no banco de dados." />
  </div>
)
