import 'server-only'
import { esc } from './format'

/** Envia e-mail pelo Resend. Sem RESEND_API_KEY, só registra no terminal. */
export async function sendEmail(to: string[], subject: string, paragraphs: string[], cta?: { label: string; path: string }) {
  let list = [...new Set(to.filter(Boolean))]
  if (!list.length) return
  // Modo de teste: com EMAIL_REDIRECIONAR_PARA definido, nenhum e-mail sai para o destinatário real
  const desvio = (process.env.EMAIL_REDIRECIONAR_PARA ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  if (desvio.length) {
    paragraphs = [...paragraphs, `[Modo de teste] Este e-mail iria para: ${list.join(', ')}.`]
    subject = '[TESTE] ' + subject
    list = desvio
  }
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')
  const F = "'Lexend Exa',Arial,Helvetica,sans-serif"
  const corpo = paragraphs.map((p) => `<p style="margin:0 0 16px 0;font-weight:300;font-size:15px;line-height:25px;color:#000049;">${esc(p)}</p>`).join('')
  const botao = cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px 0;"><tr><td style="background:#40C1AC;border-radius:2px;"><a href="${site}${cta.path}" target="_blank" style="display:inline-block;padding:15px 32px;font-family:${F};font-weight:600;font-size:15px;line-height:20px;color:#000049;text-decoration:none;">${esc(cta.label)} &rarr;</a></td></tr></table>`
    : ''
  // Visual do Design System Smart Summit 2027: navy, verde só em destaques, cantos retos
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title><link href="https://fonts.googleapis.com/css2?family=Lexend+Exa:wght@300;600&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:#F5F5F8;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F5F5F8;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;">
<tr><td style="background:#000049;padding:28px 36px;border-bottom:4px solid #40C1AC;"><span style="font-family:${F};font-size:20px;line-height:26px;color:#FFFFFF;"><span style="font-weight:600;">Smart Summit</span> <span style="font-weight:300;">2027</span></span><br><span style="font-family:${F};font-weight:300;font-size:13px;line-height:20px;color:#40C1AC;">Portal do Patrocinador</span></td></tr>
<tr><td style="background:#FFFFFF;padding:36px 36px 28px 36px;font-family:${F};color:#000049;">
<h1 style="margin:0 0 20px 0;font-family:${F};font-weight:600;font-size:21px;line-height:30px;color:#4E008E;">${esc(subject)}</h1>
${corpo}${botao}
</td></tr>
<tr><td style="background:#000049;padding:22px 36px;font-family:${F};font-weight:300;font-size:12px;line-height:19px;color:#FFFFFF;">Smart Summit 2027 &middot; 4 e 5 de março &middot; ExpoRio, Cidade Nova</td></tr>
</table>
<p style="margin:16px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:16px;color:#6B6B8A;">Mensagem automática do CAEX. Não responda este e-mail.</p>
</td></tr></table></body></html>`
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.info(`[e-mail simulado] Para: ${list.join(', ')} | ${subject}`)
    return
  }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || 'CAEX <onboarding@resend.dev>', to: list, subject, html, ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}) }),
    })
    if (!r.ok) console.error('[e-mail] falha', r.status, await r.text())
  } catch (e) {
    console.error('[e-mail] erro', e)
  }
}