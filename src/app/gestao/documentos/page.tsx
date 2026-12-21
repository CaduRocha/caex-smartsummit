import { gestaoCtx } from '@/lib/ctx'
import { can } from '@/lib/perms'
import { PageHead, NoPerm, Empty } from '@/components/ui'
import { Confirm } from '@/components/client'
import { DocumentoForm } from '@/components/DocumentoForm'
import { Icon } from '@/components/Icon'
import { dtHora, mb, type Row } from '@/lib/format'
import { deleteDocumento } from '../actions'

export default async function Documentos() {
  const c = await gestaoCtx()
  if (!can(c.admin, 'eventos')) return <NoPerm />
  const ev = c.event
  if (!ev) return <div className="card"><Empty icon="cal" title="Nenhuma edição selecionada" /></div>
  const edit = can(c.admin, 'eventos', 'editar')
  const [{ data: docs }, { data: quotas }] = await Promise.all([
    c.supabase.from('documents').select('*, quota:quotas(nome)').eq('event_id', ev.id).order('created_at', { ascending: false }),
    c.supabase.from('quotas').select('id, nome').eq('event_id', ev.id).order('ordem'),
  ])
  const ds = (docs ?? []) as Row[]
  return (
    <>
      <PageHead crumbs={[[`${ev.nome} ${ev.edicao}`, '/gestao'], ['Documentos importantes']]} title="Documentos importantes" desc="Arquivos para download dos patrocinadores: manuais, regulamentos, planta, cronograma. Valem para todos ou só para uma cota." />
      {edit && <DocumentoForm eventId={ev.id} quotas={(quotas ?? []) as { id: string; nome: string }[]} />}
      <section className="card">
        {ds.length ? (
          <div className="scroll">
            <table className="t">
              <thead><tr><th style={{ width: '34%' }}>Documento</th><th>Disponível para</th><th>Arquivo</th><th>Publicado</th><th /></tr></thead>
              <tbody>
                {ds.map((d) => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 500 }}>{d.nome}</td>
                    <td>{d.quota ? <span className="chip in">Cota {d.quota.nome}</span> : <span className="chip ok">Todos</span>}</td>
                    <td className="sm"><div style={{ overflowWrap: 'anywhere' }}>{d.file_name}</div><div className="soft">{mb(d.size_bytes)}</div></td>
                    <td className="sm">{dtHora(d.created_at)}<div className="soft">{d.created_by_nome}</div></td>
                    <td>
                      <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                        <a className="btn sm" href={`/documento?id=${d.id}`}><Icon n="down" s={14} />Baixar</a>
                        {edit && <form action={deleteDocumento}><input type="hidden" name="id" value={d.id} /><Confirm label="Confirmar exclusão">Excluir</Confirm></form>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="file" title="Nenhum documento publicado" text="Os documentos que você enviar aparecem aqui e no portal dos patrocinadores." />}
      </section>
    </>
  )
}
