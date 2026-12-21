import 'server-only'
import { createHmac, timingSafeEqual } from 'crypto'

/**
 * Link de convite/senha sem prazo de validade. O token é assinado (HMAC) e carrega um código
 * guardado no cadastro do usuário (app_metadata.convite_nonce). O link vale até a senha ser definida
 * ou até a Gestão enviar um novo; nunca expira por tempo.
 */
const chave = () => {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!k) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY')
  return k
}
const assina = (p: string) => createHmac('sha256', chave()).update(p).digest('base64url')

export function assinarConvite(email: string, nonce: string) {
  const p = Buffer.from(email).toString('base64url') + '.' + nonce
  return p + '.' + assina(p)
}

export function lerConvite(token: string): { email: string; nonce: string } | null {
  const [e, nonce, sig] = token.split('.')
  if (!e || !nonce || !sig) return null
  const esperado = assina(e + '.' + nonce)
  const a = Buffer.from(sig), b = Buffer.from(esperado)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  return { email: Buffer.from(e, 'base64url').toString(), nonce }
}
