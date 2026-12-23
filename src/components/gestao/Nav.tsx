'use client'
import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'
import { Icon } from '../Icon'

export type NavItem = { href: string; label: string; icon: string; badge?: number; group?: string }

/** Gira enquanto a página clicada carrega: o clique responde na hora */
function Pendente() {
  const { pending } = useLinkStatus()
  return pending ? <span className="nvp" aria-hidden="true" /> : null
}

export function GestaoNav({ items }: { items: NavItem[] }) {
  const path = usePathname()
  const groups: string[] = []
  items.forEach((i) => !groups.includes(i.group ?? '') && groups.push(i.group ?? ''))
  return (
    <>
      {groups.map((g) => (
        <div className="grp" key={g || 'x'}>
          {g && <div className="gt">{g}</div>}
          {items
            .filter((i) => (i.group ?? '') === g)
            .map((i) => {
              const on = i.href === '/gestao' ? path === '/gestao' : path.startsWith(i.href)
              return (
                <Link key={i.href} className="nv" href={i.href} aria-current={on ? 'page' : undefined} title={i.label}>
                  <Icon n={i.icon} />
                  <span className="lbl-n">{i.label}</span>
                  {!!i.badge && <span className="bdg lbl-n">{i.badge}</span>}
                  <Pendente />
                </Link>
              )
            })}
        </div>
      ))}
    </>
  )
}

export function PortalNav({ items }: { items: NavItem[] }) {
  const path = usePathname()
  return (
    <>
      {items.map((i) =>
        i.href === '—' ? (
          <div key={i.label} style={{ height: 1, background: 'var(--line)', margin: '12px 8px' }} />
        ) : (
          <Link key={i.href} className="nv" href={i.href} aria-current={(i.href === '/portal' ? path === '/portal' : path.startsWith(i.href)) ? 'page' : undefined}>
            <Icon n={i.icon} />
            <span>{i.label}</span>
            {!!i.badge && <span className="bdg">{i.badge}</span>}
            <Pendente />
          </Link>
        ),
      )}
    </>
  )
}
