export type Tone = 'ok' | 'wa' | 'er' | 'in' | 'mu' | 'br'

export const EVENT_STATUS: Record<string, [string, Tone]> = {
  ativa: ['Ativa', 'ok'],
  encerrada: ['Encerrada', 'mu'],
  arquivada: ['Arquivada', 'mu'],
}
export const ACESSO: Record<string, [string, Tone]> = {
  aguardando: ['Aguardando ativação', 'in'],
  ativo: ['Acesso ativo', 'ok'],
  suspenso: ['Suspenso', 'wa'],
  encerrado: ['Encerrado', 'mu'],
}
export const CONVITE: Record<string, [string, Tone]> = {
  pendente: ['Sem acesso enviado', 'mu'],
  enviado: ['Convite enviado', 'in'],
  senha_provisoria: ['Senha provisória', 'in'],
  ativado: ['Ativado', 'ok'],
  invalidado: ['Convite invalidado', 'mu'],
}
export const ENTREGA: Record<string, [string, Tone]> = {
  pendente: ['Não enviado', 'mu'],
  analise: ['Em análise', 'in'],
  aprovado: ['Aprovado', 'ok'],
  correcao: ['Correção solicitada', 'er'],
  na: ['Não se aplica', 'mu'],
}
export const THREAD: Record<string, [string, Tone]> = {
  aberta: ['Aguardando a organização', 'wa'],
  respondida: ['Respondida', 'in'],
  resolvida: ['Resolvida', 'ok'],
}
export const CATEGORIAS = ['Geral', 'Identidade da marca', 'Materiais do estande', 'Financeiro', 'Outros']

export const PERFIS: Record<string, [string, string]> = {
  admin_geral: ['Administrador geral', 'Acesso a todos os eventos e funcionalidades.'],
  admin_evento: ['Administrador do evento', 'Acesso completo aos eventos autorizados, sem criar edições nem administrar usuários.'],
  operacional: ['Operacional', 'Patrocinadores, entregas e comunicação dos eventos autorizados.'],
  financeiro: ['Financeiro', 'Consulta de patrocinadores e informações autorizadas.'],
}

/** Nome legível do item de entrega */
export function itemNome(item: string, pecas: Record<string, any>[] = []) {
  if (item === 'logo') return 'Logomarca vetorizada'
  if (item === 'brandbook') return 'Manual da marca (Brandbook)'
  const p = pecas.find((x) => 'art:' + x.chave === item)
  return p ? p.nome : 'Arte do estande'
}
