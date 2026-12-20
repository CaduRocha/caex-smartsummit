import 'server-only'
import { esc } from './format'

/** Envia e-mail pelo Resend. Sem RESEND_API_KEY, só registra no terminal. */
export async function sendEmail(to: string[], subject: string, paragraphs: string[], cta?: { label: string; path: string }) {
  const list = [...new Set(to.filter(Boolean))]
  if (!list.length) return
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#0F172A">
<div style="background:#000049;color:#fff;padding:18px 24px;font-weight:700;font-size:18px">CAEX <span style="color:#40C1AC;font-weight:400;font-size:13px">Smart Summit</span></div>
<div style="padding:24px;border:1px solid #E6E9F0;border-top:0">${paragraphs.map((p) => `<p style="margin:0 0 12px;line-height:1.5">${esc(p)}</p>`).join('')}
${cta ? `<p style="margin:20px 0 0"><a href="${site}${cta.path}" style="background:#000049;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:600">${esc(cta.label)}</a></p>` : ''}
</div><p style="font-size:12px;color:#64748B;padding:0 24px">Mensagem automática do CAEX. Não responda este e-mail.</p></div>`
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.info(`[e-mail simulado] Para: ${list.join(', ')} | ${subject}`)
    return
  }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || 'CAEX <onboarding@resend.dev>', to: list, subject, html }),
    })
    if (!r.ok) console.error('[e-mail] falha', r.status, await r.text())
  } catch (e) {
    console.error('[e-mail] erro', e)
  }
}
