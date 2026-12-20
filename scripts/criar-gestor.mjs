// Cria o primeiro usuário da Gestão (Administrador geral) com senha provisória.
// Uso: npm run criar-gestor -- seu@email.com "Seu Nome" "SenhaProvisoria1"
// Lê NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY do .env.local.
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
)
const [email, nome, senha] = process.argv.slice(2)
if (!email || !nome || !senha) {
  console.error('Uso: npm run criar-gestor -- email@dominio.com "Nome" "SenhaProvisoria1"')
  process.exit(1)
}
if (senha.length < 8 || !/[A-Z]/.test(senha) || !/\d/.test(senha)) {
  console.error('A senha precisa de 8 caracteres, uma letra maiúscula e um número.')
  process.exit(1)
}
const a = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })

let userId
const { data, error } = await a.auth.admin.createUser({ email, password: senha, email_confirm: true, app_metadata: { trocar_senha: true }, user_metadata: { nome } })
if (error) {
  if (!/already|registered|exists/i.test(error.message)) throw error
  const { data: l, error: e2 } = await a.auth.admin.generateLink({ type: 'magiclink', email })
  if (e2) throw e2
  userId = l.user.id
  await a.auth.admin.updateUserById(userId, { password: senha, app_metadata: { trocar_senha: true } })
  console.log('A conta já existia: senha provisória redefinida.')
} else userId = data.user.id

const perms = Object.fromEntries(['dashboard', 'eventos', 'patrocinadores', 'entregas', 'comunicacao', 'usuarios', 'configuracoes'].map((m) => [m, ['ver', 'criar', 'editar', 'aprovar', 'excluir', 'admin']]))
const { error: e3 } = await a.from('admin_users').upsert({ user_id: userId, nome, email, perfil: 'admin_geral', permissions: perms, todos_eventos: true, ativo: true })
if (e3) throw e3
console.log(`Pronto: ${email} é Administrador geral. Entre em http://localhost:3000 com a senha provisória; o sistema pede a troca no primeiro acesso.`)
