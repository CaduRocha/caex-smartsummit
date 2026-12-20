import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireUser, myParticipationIds } from '@/lib/ctx'
import { Logo, Icon } from '@/components/Icon'
import { EVENT_STATUS } from '@/lib/labels'
import { dt } from '@/lib/format'

export const dynamic = 'force-dynamic'

export default async function Escolher() {
  const c = await requireUser()
  const ids = await myParticipationIds(c)
  if (!c.admin && ids.length <= 1) redirect(ids.length ? '/portal' : '/sem-acesso')
  const { data: parts } = ids.length
    ? await c.supabase.from('participations').select('id, company:companies(nome_fantasia), event:events(*), quota:quotas(nome)').in('id', ids)
    : { data: [] as any[] }
  const nome = (c.contact?.nome || c.admin?.nome || '').split(' ')[0]
  return (
    <div className="env-p" style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header className="ptop">
        <Logo c1="#40C1AC" c2="#FFFFFF" k="#4E008E" s={30} />
        <div style={{ fontWeight: 700 }}>CAEX</div>
        <a className="btn sm sp" style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.2)' }} href="/sair"><Icon n="out" s={16} />Sair</a>
      </header>
      <main style={{ maxWidth: 760, margin: '0 auto', padding: '48px 20px' }}>
        <h1 style={{ fontSize: 28 }}>Olá{nome ? `, ${nome}` : ''}. Onde você quer entrar?</h1>
        <p className="mut" style={{ margin: '8px 0 28px' }}>O seu acesso está autorizado em mais de um lugar. Os dados de cada um ficam separados.</p>
        <div style={{ display: 'grid', gap: 12 }}>
          {c.admin && (
            <Link className="ocard" href="/gestao" style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <span style={{ width: 48, height: 48, borderRadius: 12, background: '#000049', color: '#40C1AC', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon n="grid" s={22} /></span>
              <span style={{ flex: 1 }}><b style={{ fontWeight: 600, fontSize: 16, display: 'block' }}>Gestão</b><span className="sm mut">Administração de eventos e patrocinadores</span></span>
              <Icon n="rt" />
            </Link>
          )}
          {(parts ?? []).map((p: any) => (
            <a key={p.id} className="ocard" href={`/portal/trocar?id=${p.id}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <span style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--tint)', color: '#4E008E', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>{String(p.event.edicao).slice(-2)}</span>
              <span style={{ flex: 1 }}>
                <b style={{ fontWeight: 600, fontSize: 16, display: 'block' }}>{p.event.nome} {p.event.edicao}</b>
                <span className="sm mut">{p.company.nome_fantasia} · Cota {p.quota.nome} · {dt(p.event.inicio)} a {dt(p.event.fim)}</span>
              </span>
              <span className={`chip ${p.event.status === 'ativa' ? 'ok' : 'mu'}`}>{p.event.status === 'ativa' ? 'Em andamento' : EVENT_STATUS[p.event.status]?.[0]}</span>
              <Icon n="rt" />
            </a>
          ))}
        </div>
      </main>
    </div>
  )
}
