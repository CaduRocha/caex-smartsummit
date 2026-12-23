'use client'
import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'
import { Icon } from './Icon'

export type BottomItem = { href: string; label: string; icon: string; badge?: number; match?: string[] }

function Girando() {
  const { pending } = useLinkStatus()
  return pending ? <span className="bn-spin" aria-hidden="true" /> : null
}

/** Barra inferior de abas (só aparece no celular). O último botão, "Mais", abre o menu completo. */
export function BottomNav({ items, target }: { items: BottomItem[]; target: string }) {
  const path = usePathname()
  return (
    <nav className="bnav" aria-label="Navegação principal">
      {items.map((i) => {
        const on = (i.match ?? [i.href]).some((m) => (m === '/gestao' || m === '/portal' ? path === m : path.startsWith(m)))
        return (
          <Link key={i.href} href={i.href} className="bn" aria-current={on ? 'page' : undefined}>
            <span className="bn-ic">
              <Icon n={i.icon} s={22} />
              {!!i.badge && <span className="bdg pin">{i.badge}</span>}
              <Girando />
            </span>
            <span className="bn-lb">{i.label}</span>
          </Link>
        )
      })}
      <button type="button" className="bn" aria-label="Abrir o menu completo" onClick={() => document.querySelector(target)?.classList.toggle('mob')}>
        <span className="bn-ic"><Icon n="menu" s={22} /></span>
        <span className="bn-lb">Mais</span>
      </button>
    </nav>
  )
}
