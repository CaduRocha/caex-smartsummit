import { Suspense } from 'react'
import { portalCtx } from '@/lib/ctx'
import { EVENT_STATUS } from '@/lib/labels'
import { ini } from '@/lib/format'
import { Icon, Logo } from '@/components/Icon'
import { Flash, NavToggle, CloseOnNav } from '@/components/client'
import { PortalNav, type NavItem } from '@/components/gestao/Nav'
import { BottomNav, type BottomItem } from '@/components/BottomNav'

export const dynamic = 'force-dynamic'

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const c = await portalCtx()
  const { part: p, company: co, event: ev, quota: q } = c
  const nome = c.preview ? `Gestão: ${c.admin?.nome}` : (c.contact?.nome ?? c.user.email ?? '')
  const items: NavItem[] = [
    { href: '/portal', label: 'Início', icon: 'home' },
    { href: '/portal/empresa', label: 'Minha empresa', icon: 'bld' },
    { href: '/portal/identidade', label: 'Identidade da marca', icon: 'target' },
    { href: '/portal/materiais', label: 'Materiais do estande', icon: 'img' },
    { href: '/portal/documentos', label: 'Documentos importantes', icon: 'file' },
    { href: '—', label: 'div', icon: '' },
    { href: '/portal/mensagens', label: 'Mensagens', icon: 'mail', badge: c.unread },
    { href: '/portal/ajuda', label: 'Central de ajuda', icon: 'help' },
    { href: '/portal/acesso', label: 'Meu acesso', icon: 'lock' },
  ]
  const abas: BottomItem[] = [
    { href: '/portal', label: 'Início', icon: 'home' },
    { href: '/portal/identidade', label: 'Entregas', icon: 'chk', match: ['/portal/identidade', '/portal/materiais'] },
    { href: '/portal/documentos', label: 'Documentos', icon: 'file' },
    { href: '/portal/mensagens', label: 'Mensagens', icon: 'mail', badge: c.unread },
  ]
  return (
    <div className="env-p pwrap" id="pwrap" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <CloseOnNav target="#pwrap" />
      <NavToggle target="#pwrap" mode="mob" label="Fechar menu" className="scrim-btn"><span /></NavToggle>
      {c.preview && (
        <div className="prevbar" role="status">
          <span style={{ color: '#40C1AC', display: 'flex' }}><Icon n="eye" s={18} /></span>
          <span style={{ flex: '1 1 280px' }}>Visualização da Gestão: você vê o portal como este patrocinador vê. <b style={{ fontWeight: 600 }}>Nada pode ser enviado ou alterado aqui.</b></span>
          <a className="btn sm" style={{ background: '#40C1AC', borderColor: '#40C1AC', color: '#000049' }} href="/portal/sair-visualizacao"><Icon n="lt" s={16} />Voltar para a Gestão</a>
        </div>
      )}
      <header className="ptop ptopm" style={c.preview ? { position: 'relative' } : undefined}>
        <NavToggle target="#pwrap" mode="mob" label="Abrir menu" className="btn ic burger"><Icon n="menu" /></NavToggle>
        <div className="row" style={{ gap: 10, flexWrap: 'nowrap' }}>
          <Logo c1="#40C1AC" c2="#FFFFFF" k="#4E008E" s={30} />
          <div className="hide-m"><div style={{ fontWeight: 700, letterSpacing: '-.02em' }}>CAEX</div><div style={{ fontSize: 11, fontWeight: 600, color: '#40C1AC', letterSpacing: '.06em' }}>PATROCINADOR</div></div>
        </div>
        <div className="row" style={{ gap: 12, paddingLeft: 18, borderLeft: '1px solid rgba(255,255,255,.16)', flexWrap: 'nowrap' }}>
          <span style={{ width: 34, height: 34, borderRadius: 8, background: '#fff', color: '#4E008E', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>{ini(co.nome_fantasia)}</span>
          <span>
            <span style={{ display: 'block', fontWeight: 600 }}>{co.nome_fantasia}</span>
            <span style={{ display: 'block', fontSize: 12, color: '#40C1AC' }}>{ev.nome} {ev.edicao} · Cota {q.nome}</span>
          </span>
          {c.multi && <a href="/escolher" style={{ color: '#fff', fontSize: 13, textDecoration: 'underline' }}>Trocar</a>}
        </div>
        <div className="row sp" style={{ gap: 10, flexWrap: 'nowrap' }}>
          <a className="btn ic hide-m" style={{ position: 'relative', background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.2)' }} href="/portal/mensagens" aria-label="Mensagens da organização">
            <Icon n="bell" />{!!c.unread && <span className="bdg pin">{c.unread}</span>}
          </a>
          <span style={{ width: 34, height: 34, borderRadius: '50%', background: '#40C1AC', color: '#000049', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{ini(nome)}</span>
          <span className="hide-m" style={{ fontSize: 14, fontWeight: 500 }}>{nome}</span>
          {!c.preview && <a className="btn sm" style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.2)' }} href="/sair"><Icon n="out" s={16} /><span className="hide-m">Sair</span></a>}
        </div>
      </header>
      <div style={{ flex: 1, display: 'flex' }}>
        <nav className="pside" aria-label="Menu do patrocinador"><PortalNav items={items} /></nav>
        <main className="page" style={{ maxWidth: 1200 }}>
          {!c.preview && ev.status !== 'ativa' && <div className="row note wa"><Icon n="alert" s={16} />Edição {EVENT_STATUS[ev.status]?.[0].toLowerCase()}. Você pode consultar, mas não enviar ou alterar informações.</div>}
          {!c.preview && ev.status === 'ativa' && p.acesso === 'suspenso' && <div className="row note wa"><Icon n="alert" s={16} />Acesso suspenso pela organização. Somente consulta.</div>}
          {children}
        </main>
      </div>
      <BottomNav target="#pwrap" items={abas} />
      <Suspense><Flash /></Suspense>
    </div>
  )
}
