import { Suspense } from 'react'
import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { EVENT_STATUS, PERFIS } from '@/lib/labels'
import { dt, ini } from '@/lib/format'
import { Icon, Logo } from '@/components/Icon'
import { Flash, NavToggle, CloseOnNav, NavSelect } from '@/components/client'
import { GestaoNav, type NavItem } from '@/components/gestao/Nav'

export const dynamic = 'force-dynamic'

export default async function GestaoLayout({ children }: { children: React.ReactNode }) {
  const c = await gestaoCtx()
  const ev = c.event
  let unread = 0
  let analise = 0
  if (ev) {
    const [{ count: u }, { count: a }] = await Promise.all([
      c.supabase.from('threads').select('id, participations!inner(event_id)', { count: 'exact', head: true }).eq('participations.event_id', ev.id).eq('lida_gestao', false),
      c.supabase.from('deliveries').select('id, participations!inner(event_id)', { count: 'exact', head: true }).eq('participations.event_id', ev.id).eq('status', 'analise'),
    ])
    unread = u ?? 0
    analise = a ?? 0
  }
  const A = c.admin
  const items: NavItem[] = [
    can(A, 'dashboard') && { href: '/gestao', label: 'Dashboard', icon: 'grid' },
    can(A, 'eventos') && { href: '/gestao/eventos', label: 'Eventos', icon: 'cal' },
    can(A, 'patrocinadores') && { href: '/gestao/patrocinadores', label: 'Patrocinadores', icon: 'bld', group: 'PATROCÍNIO' },
    can(A, 'eventos') && { href: '/gestao/documentos', label: 'Documentos importantes', icon: 'file', group: 'PATROCÍNIO' },
    can(A, 'entregas') && { href: '/gestao/entregas', label: 'Entregas e obrigações', icon: 'chk', badge: analise, group: 'PATROCÍNIO' },
    can(A, 'comunicacao') && { href: '/gestao/comunicacao', label: 'Comunicação', icon: 'bell', badge: unread, group: 'PATROCÍNIO' },
    can(A, 'usuarios') && { href: '/gestao/usuarios', label: 'Usuários e permissões', icon: 'users', group: 'ADMINISTRAÇÃO' },
    can(A, 'configuracoes') && { href: '/gestao/auditoria', label: 'Auditoria', icon: 'list', group: 'ADMINISTRAÇÃO' },
  ].filter(Boolean) as NavItem[]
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
        <GestaoNav items={items} />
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
        <header className="top">
          <NavToggle target="#gshell" mode="mob" label="Abrir menu"><Icon n="menu" /></NavToggle>
          {ev ? (
            <div className="row" style={{ gap: 10 }}>
              <span style={{ width: 34, height: 34, borderRadius: 8, background: '#000049', color: '#40C1AC', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{String(ev.edicao).slice(-2)}</span>
              <NavSelect label="Trocar de evento" options={evOpts} value={ev.id} base="/gestao/evento?id=" style={{ height: 40, width: 'auto', fontSize: 14, fontWeight: 600 }} />
              <span className="sm soft hide-m">{dt(ev.inicio).slice(0, 5)} a {dt(ev.fim)} · {ev.local}</span>
            </div>
          ) : (
            <span className="mut">Nenhuma edição cadastrada</span>
          )}
          <div className="row sp" style={{ gap: 8, flexWrap: 'nowrap' }}>
            {can(A, 'comunicacao') && (
              <a className="btn ic" style={{ position: 'relative' }} href="/gestao/comunicacao" aria-label="Mensagens dos patrocinadores">
                <Icon n="bell" />
                {!!unread && <span className="bdg pin">{unread}</span>}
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
      <Suspense>
        <Flash />
      </Suspense>
    </div>
  )
}
