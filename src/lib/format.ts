export type Row = Record<string, any>

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export const brl = (n: number | null | undefined) =>
  n == null ? '—' : Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

/** 'AAAA-MM-DD' → 'DD/MM/AAAA' sem passar por fuso horário */
export const dt = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—')
export const ddmm = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '—')

export const dtHora = (s?: string | null) =>
  s
    ? new Date(s).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '')
    : '—'

export const mb = (bytes: number) => {
  const n = bytes / 1048576
  return n >= 1 ? `${(n >= 100 ? Math.round(n) : n.toFixed(1)).toString().replace('.', ',')} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export const ini = (n: string) =>
  String(n || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

/** Hoje em Brasília, 'AAAA-MM-DD' */
export const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })

export const diasAte = (s?: string | null) => {
  if (!s) return null
  const a = new Date(hoje() + 'T12:00:00Z').getTime()
  const b = new Date(s + 'T12:00:00Z').getTime()
  return Math.round((b - a) / 864e5)
}

export const maskCnpj = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 14)
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2')
}

export const parseValor = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').replace(/[^\d,]/g, '').replace(',', '.')
  const n = Number(s)
  return s && !Number.isNaN(n) && n > 0 ? n : null
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim()

export const okUrl = (path: string, msg: string) => `${path}${path.includes('?') ? '&' : '?'}ok=${encodeURIComponent(msg)}`
export const erroUrl = (path: string, msg: string) => `${path}${path.includes('?') ? '&' : '?'}erro=${encodeURIComponent(msg)}`
