import 'server-only'
import { createClient } from '@supabase/supabase-js'

/** Cliente com a chave secreta. Só no servidor, só para Auth (convites, senhas) e cadastro de usuários da Gestão. */
export function sbAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY no .env.local')
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
