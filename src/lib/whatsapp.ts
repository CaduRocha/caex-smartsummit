import 'server-only'

/** Só dígitos; assume Brasil (55) quando vier sem código do país */
export function normalizarTelefone(v: string) {
  const d = (v ?? '').replace(/\D/g, '')
  if (d.length === 10 || d.length === 11) return '55' + d
  return d
}
export const telefoneValido = (v: string) => {
  const d = normalizarTelefone(v)
  return d.length >= 12 && d.length <= 15
}

/**
 * Envia texto por WhatsApp usando uma API NÃO oficial (Evolution API, auto-hospedada, ligada a um número por QR code).
 * Variáveis: WHATSAPP_API_URL (ex.: https://evolution.suaempresa.com), WHATSAPP_API_KEY, WHATSAPP_INSTANCE.
 */
export async function enviarWhatsapp(telefone: string, texto: string) {
  const base = (process.env.WHATSAPP_API_URL ?? '').replace(/\/+$/, '')
  const key = process.env.WHATSAPP_API_KEY
  const inst = process.env.WHATSAPP_INSTANCE
  if (!base || !key || !inst) throw new Error('WhatsApp não configurado (WHATSAPP_API_URL, WHATSAPP_API_KEY e WHATSAPP_INSTANCE na Vercel)')
  if (!telefoneValido(telefone)) throw new Error('Telefone do contato inválido. Use DDD + número.')
  const res = await fetch(`${base}/message/sendText/${encodeURIComponent(inst)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key },
    body: JSON.stringify({ number: normalizarTelefone(telefone), text: texto }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`Falha no envio pelo WhatsApp (${res.status}). Confira se o número está conectado na API.`)
}
