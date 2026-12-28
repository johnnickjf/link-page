/**
 * Versão dos Termos de Uso e da Política de Privacidade, enviada no cadastro para
 * guardar o que a pessoa aceitou. Mudou o texto de /termos ou /privacidade? Troque aqui.
 */
export const TERMS_VERSION = '2026-12-26'
export const TERMS_DATE_LABEL = '26 de dezembro de 2026'

export const CONTACT_EMAIL = 'contato@linkland.me'
export const INSTAGRAM_URL = 'https://www.instagram.com/linkland.me/'

/** Motivos de denúncia (os mesmos do backend, em moderation/schemas). */
export const REPORT_REASONS = [
  { value: 'gambling', label: 'Apostas, cassino ou jogos de azar', short: 'Apostas' },
  { value: 'scam', label: 'Golpe, fraude ou phishing', short: 'Golpe' },
  { value: 'impersonation', label: 'Se passa por outra pessoa ou marca', short: 'Falsa identidade' },
  { value: 'minors', label: 'Coloca criança ou adolescente em risco', short: 'Criança ou adolescente' },
  { value: 'adult', label: 'Conteúdo sexual', short: 'Conteúdo sexual' },
  { value: 'hate', label: 'Ódio, ameaça ou violência', short: 'Ódio ou ameaça' },
  { value: 'copyright', label: 'Usa conteúdo meu sem autorização', short: 'Direito autoral' },
  { value: 'illegal', label: 'Venda ou conteúdo ilegal', short: 'Ilegal' },
  { value: 'other', label: 'Outro motivo', short: 'Outro' },
] as const

export type ReportReason = (typeof REPORT_REASONS)[number]['value']

export function reportReasonLabel(value: string): string {
  return REPORT_REASONS.find((r) => r.value === value)?.short ?? value
}

/** Motivo sugerido ao tirar uma página do ar a partir de uma denúncia. */
export function moderationReason(value: string): string {
  if (value === 'gambling') {
    return 'Divulgação de apostas ou jogos de azar (seção 4.2 dos Termos de Uso)'
  }
  const reason = REPORT_REASONS.find((r) => r.value === value)
  return reason && value !== 'other' ? `${reason.short} (seção 4.1 dos Termos de Uso)` : ''
}
