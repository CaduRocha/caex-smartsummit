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
/** Link que abre a conversa no WhatsApp (Web ou app), sem mensagem pré-preenchida */
export const linkWhatsapp = (v: string) => `https://wa.me/${normalizarTelefone(v)}`
