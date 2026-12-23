import { Suspense } from 'react'
import { gestaoCtx, contagensGestao } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { EVENT_STATUS, PERFIS } from '@/lib/labels'
import { dt, ini } from '@/lib/format'
import { Icon, Logo } from '@/components/Icon'
import { Flash, NavToggle, CloseOnNav, NavSelect } from '@/components/client'
import { GestaoNav, type NavItem } from '@/components/gestao/Nav'
import { BottomNav, type BottomItem } from '@/components/BottomNav'

export const dynamic = 'force-dynamic'

/** Menu e sino: aparecem na hora e os números chegam depois, sem segurar a página */
async function MenuComSelos({ items, eventId }: { items: NavItem[]; eventId: string }) {
  const { unread, analise } = await contagensGestao(eventId)
  return <GestaoNav items={items.map((i) => (i.href === '/gestao/entregas' ? { ...i, badge: analise } : i.href === '/gestao/comunicacao' ? { ...i, badge: unread } : i))} />
}
const ABAS = ['/gestao/patrocinadores', '/gestao/documentos', '/gestao/entregas', '/gestao/comunicacao']
const ABA_NOME: Record<string, string> = { '/gestao/patrocinadores': 'Patrocinadores', '/gestao/documentos': 'Documentos', '/gestao/entregas': 'Entregas', '/gestao/comunicacao': 'Comunicação' }
async function AbasComSelos({ items, eventId }: { items: BottomItem[]; eventId: string }) {
  const { unread, analise } = await contagensGestao(eventId)
  return <BottomNav target="#gshell" items={items.map((i) => (i.href === '/gestao/entregas' ? { ...i, badge: analise } : i.href === '/gestao/comunicacao' ? { ...i, badge: unread } : i))} />
}
async function Sino({ eventId }: { eventId: string }) {
  const { unread } = await contagensGestao(eventId)
  return unread ? <span className="bdg pin">{unread}</span> : null
}

export default async function GestaoLayout({ children }: { children: React.ReactNode }) {
  const c = await gestaoCtx()
  const ev = c.event
  const A = c.admin
  const items: NavItem[] = [
    can(A, 'dashboard') && { href: '/gestao', label: 'Dashboard', icon: 'grid' },
    can(A, 'eventos') && { href: '/gestao/eventos', label: 'Eventos', icon: 'cal' },
    can(A, 'patrocinadores') && { href: '/gestao/patrocinadores', label: 'Patrocinadores', icon: 'bld', group: 'PATROCÍNIO' },
    can(A, 'eventos') && { href: '/gestao/documentos', label: 'Documentos importantes', icon: 'file', group: 'PATROCÍNIO' },
    can(A, 'entregas') && { href: '/gestao/entregas', label: 'Entregas e obrigações', icon: 'chk', group: 'PATROCÍNIO' },
    can(A, 'comunicacao') && { href: '/gestao/comunicacao', label: 'Comunicação', icon: 'bell', group: 'PATROCÍNIO' },
    can(A, 'usuarios') && { href: '/gestao/usuarios', label: 'Usuários e permissões', icon: 'users', group: 'ADMINISTRAÇÃO' },
    can(A, 'configuracoes') && { href: '/gestao/auditoria', label: 'Auditoria', icon: 'list', group: 'ADMINISTRAÇÃO' },
  ].filter(Boolean) as NavItem[]
  const abas: BottomItem[] = ABAS.map((h) => items.find((i) => i.href === h)).filter(Boolean).map((i) => ({ href: i!.href, label: ABA_NOME[i!.href], icon: i!.icon }))
  const evOpts: [string, string][] = c.events.filter((e) => e.status !== 'arquivada' || e.id === ev?.id).map((e) => [e.id, `${e.nome} ${e.edicao} · ${EVENT_STATUS[e.status]?.[0]}`])
  return (
    <div className="shell" id="gshell">
      <CloseOnNav target="#gshell" />
      <NavToggle target="#gshell" mode="mob" label="Fechar menu" className="scrim-btn">
        <span />
      </NavToggle>
      <nav className="side" aria-label="Menu da Gestão">
        <div className="row" style={{ justifyContent: 'space-between', padding: '2px 6px', flexWrap: 'nowrap' }}>
          <div className="row" style={{ gap: 10, flexWrap: 'nowrap' }}>
            <Logo c1="#40C1AC" c2="#FFFFFF" k="#000049" s={30} />
            <div className="lbl-n">
              <div style={{ fontWeight: 700, letterSpacing: '-.02em' }}>CAEX</div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--hi)', letterSpacing: '.06em' }}>GESTÃO</div>
            </div>
          </div>
          <NavToggle target="#gshell" mode="col" label="Recolher ou expandir o menu" className="btn ic sm hide-m">
            <Icon n="lt" s={16} w={2} />
          </NavToggle>
        </div>
        <Suspense fallback={<GestaoNav items={items} />}>
          {ev ? <MenuComSelos items={items} eventId={ev.id} /> : <GestaoNav items={items} />}
        </Suspense>
        <div className="row" style={{ marginTop: 'auto', padding: '12px 8px 0', borderTop: '1px solid rgba(255,255,255,.08)', flexWrap: 'nowrap', gap: 10 }}>
          <div style={{ width: 34, height: 34, flex: 'none', borderRadius: '50%', background: '#40C1AC', color: '#000049', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{ini(A.nome)}</div>
          <div className="lbl-n" style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{A.nome}</div>
            <div style={{ fontSize: 12, color: '#8494B8' }}>{PERFIS[A.perfil]?.[0]}</div>
          </div>
          <a className="lbl-n" href="/sair" title="Sair" style={{ color: '#C7D2E8' }}><Icon n="out" s={18} /></a>
        </div>
      </nav>
      <div className="main">
        <header className="top gtop">
          <NavToggle target="#gshell" mode="mob" label="Abrir menu"><Icon n="menu" /></NavToggle>
          {ev ? (
            <div className="row" style={{ gap: 10 }}>
              <span style={{ width: 34, height: 34, borderRadius: 8, background: '#000049', color: '#40C1AC', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{String(ev.edicao).slice(-2)}</span>
              {evOpts.length > 1 ? (
                <NavSelect label="Trocar de evento" options={evOpts} value={ev.id} base="/gestao/evento?id=" style={{ height: 40, width: 'auto', fontSize: 14, fontWeight: 600 }} />
              ) : (
                <span style={{ fontWeight: 600, fontSize: 15 }}>{ev.nome} {ev.edicao}</span>
              )}
              <span className="sm soft hide-m">{dt(ev.inicio).slice(0, 5)} a {dt(ev.fim)} · {ev.local}</span>
            </div>
          ) : (
            <span className="mut">Nenhuma edição cadastrada</span>
          )}
          <div className="row sp" style={{ gap: 8, flexWrap: 'nowrap' }}>
            {can(A, 'comunicacao') && (
              <a className="btn ic hide-m" style={{ position: 'relative' }} href="/gestao/comunicacao" aria-label="Mensagens dos patrocinadores">
                <Icon n="bell" />
                {ev && <Suspense><Sino eventId={ev.id} /></Suspense>}
              </a>
            )}
            <a className="btn sm" href="/sair"><Icon n="out" s={16} /><span className="hide-m">Sair</span></a>
          </div>
        </header>
        {ev && ev.status !== 'ativa' && (
          <div className="row" style={{ background: 'var(--wab)', color: 'var(--wa)', padding: '10px 28px', fontSize: 14 }}>
            <Icon n="alert" s={16} />Edição {EVENT_STATUS[ev.status]?.[0].toLowerCase()}: dados disponíveis para consulta.
          </div>
        )}
        <main className="page">{children}</main>
      </div>
      <Suspense fallback={<BottomNav target="#gshell" items={abas} />}>
        {ev ? <AbasComSelos items={abas} eventId={ev.id} /> : <BottomNav target="#gshell" items={abas} />}
      </Suspense>
      <Suspense>
        <Flash />
      </Suspense>
    </div>
  )
}
