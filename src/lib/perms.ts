import type { Row } from './format'

export const MODULOS: [string, string][] = [
  ['dashboard', 'Dashboard'],
  ['eventos', 'Eventos'],
  ['patrocinadores', 'Patrocinadores'],
  ['entregas', 'Entregas e obrigações'],
  ['comunicacao', 'Comunicação'],
  ['usuarios', 'Usuários e permissões'],
  ['configuracoes', 'Configurações e auditoria'],
]
export const ACOES: [string, string][] = [
  ['ver', 'Visualizar'],
  ['criar', 'Criar'],
  ['editar', 'Editar'],
  ['aprovar', 'Aprovar'],
  ['excluir', 'Excluir'],
  ['admin', 'Administrar'],
]

export function permsDe(perfil: string): Record<string, string[]> {
  const all = ACOES.map((a) => a[0])
  const o: Record<string, string[]> = {}
  MODULOS.forEach(([m]) => (o[m] = []))
  if (perfil === 'admin_geral') MODULOS.forEach(([m]) => (o[m] = [...all]))
  if (perfil === 'admin_evento') {
    MODULOS.forEach(([m]) => (o[m] = ['ver', 'criar', 'editar', 'aprovar']))
    o.eventos = ['ver', 'editar']
    o.usuarios = ['ver']
    o.configuracoes = ['ver']
  }
  if (perfil === 'operacional') {
    o.dashboard = ['ver']
    o.patrocinadores = ['ver', 'editar']
    o.entregas = ['ver', 'editar', 'aprovar']
    o.comunicacao = ['ver', 'criar']
  }
  if (perfil === 'financeiro') {
    o.dashboard = ['ver']
    o.patrocinadores = ['ver']
  }
  return o
}

export const can = (admin: Row | null | undefined, modulo: string, acao = 'ver') =>
  !!admin && admin.ativo && (admin.perfil === 'admin_geral' || (admin.permissions?.[modulo] ?? []).includes(acao))

export const canPreview = (admin: Row | null | undefined) => !!admin && ['admin_geral', 'admin_evento'].includes(admin.perfil)
