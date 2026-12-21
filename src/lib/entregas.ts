import type { Row } from './format'
import { hoje } from './format'

/** Edição com os prazos desta participação (prazo individual, se houver, no lugar do padrão da edição) */
export const evDe = (ev: Row, p?: Row | null): Row => ({
  ...ev,
  prazo_logo: p?.prazo_logo ?? ev.prazo_logo,
  prazo_brandbook: p?.prazo_brandbook ?? ev.prazo_brandbook,
  prazo_artes: p?.prazo_artes ?? ev.prazo_artes,
})

export function prazoDe(item: string, ev: Row) {
  if (item === 'logo') return ev.prazo_logo as string | null
  if (item === 'brandbook') return ev.prazo_brandbook as string | null
  return ev.prazo_artes as string | null
}

export const atrasado = (d: Row, ev: Row) => {
  const p = prazoDe(d.item, ev)
  return !!p && p < hoje() && !['aprovado', 'na', 'analise'].includes(d.status)
}

/** % de itens aprovados, sem contar os que não se aplicam */
export function concl(ds: Row[]) {
  const valid = ds.filter((d) => d.status !== 'na')
  if (!valid.length) return 0
  return Math.round((100 * valid.filter((d) => d.status === 'aprovado').length) / valid.length)
}

export function situacao(p: Row, ds: Row[], ev: Row): [string, 'ok' | 'wa' | 'er' | 'in' | 'mu'] {
  if (p.acesso === 'aguardando') return ['Aguardando acesso', 'mu']
  if (p.acesso === 'suspenso') return ['Acesso suspenso', 'wa']
  if (p.acesso === 'encerrado') return ['Encerrado', 'mu']
  const l = ds.filter((d) => atrasado(d, ev)).length
  const c = ds.filter((d) => d.status === 'correcao').length
  const a = ds.filter((d) => d.status === 'analise').length
  if (l) return [`${l} atrasado${l > 1 ? 's' : ''}`, 'er']
  if (c) return [`${c} em correção`, 'wa']
  if (a) return [`${a} em análise`, 'in']
  if (concl(ds) === 100) return ['Concluído', 'ok']
  return ['Em dia', 'ok']
}

export const ordemItem = (item: string) => (item === 'logo' ? 0 : item === 'brandbook' ? 1 : 2)

/** Formatos aceitos por tipo de entrega */
export function formatosDe(item: string): [string[], string] {
  if (item === 'logo') return [['ai', 'eps', 'svg', 'pdf'], 'AI, EPS, SVG ou PDF vetorial']
  if (item === 'brandbook') return [['pdf'], 'PDF']
  return [['pdf', 'ai', 'eps', 'tif', 'tiff', 'jpg', 'jpeg', 'png', 'zip'], 'PDF, AI, EPS, TIFF, JPG, PNG ou ZIP']
}
