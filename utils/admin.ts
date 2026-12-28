import type { AdminMilestone, AdminOfferStatus, EmailStatus, InviteArea, InviteGoal, InviteTarget, Plan, SupportStatus, SupportType } from '~/types/api'
import type { AccessStatus, PageEdit } from '~/types/assist'

export const planLabel: Record<Plan, string> = {
  free: 'Free',
  premium: 'Premium',
  gamer: 'Gamer',
  custom: 'Personalizado',
}

export const planBadgeColor: Record<Plan, 'neutral' | 'warning' | 'primary' | 'success'> = {
  free: 'neutral',
  premium: 'warning',
  gamer: 'success',
  custom: 'primary',
}

export const supportTypeLabel: Record<SupportType, string> = {
  support: 'Suporte',
  question: 'Dúvida',
  suggestion: 'Sugestão',
  bug_report: 'Relatar problema',
  billing: 'Financeiro',
  other: 'Outro',
}

export const supportStatusLabel: Record<SupportStatus, string> = {
  open: 'Esperando resposta',
  answered: 'Respondida',
  closed: 'Fechada',
}

export const supportStatusBadgeColor: Record<
  SupportStatus,
  'warning' | 'success' | 'neutral'
> = {
  open: 'warning',
  answered: 'success',
  closed: 'neutral',
}

export function formatDate(iso?: string, monthFormat: 'short' | 'long' = 'short'): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: monthFormat,
    year: 'numeric',
  })
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

// ---- E-mails (/admin/emails e detalhe da pessoa) ----
export const emailKindLabel: Record<string, string> = {
  milestone: 'Parabéns pelas visitas',
  monthly_report: 'Resumo mensal',
  premium_invite: 'Convite Premium',
  invite: 'Convite a parceiro',
  welcome: 'Boas-vindas',
  account_access: 'Acesso à conta',
  email_verification: 'Confirmação de e-mail',
  password_reset: 'Nova senha',
  password_changed: 'Senha alterada',
  billing: 'Assinatura',
  support_reply: 'Resposta do suporte',
  moderation: 'Moderação',
}

export const emailStatusLabel: Record<EmailStatus, string> = {
  sent: 'Enviado',
  failed: 'Falhou',
  sending: 'Enviando',
}

export const emailStatusColor: Record<EmailStatus, 'success' | 'error' | 'neutral'> = {
  sent: 'success',
  failed: 'error',
  sending: 'neutral',
}

// ---- Marcos de visitas (/admin/visitas) ----
const milestoneSkipLabel: Record<string, string> = {
  plano: 'Não é Free, não enviado',
  marco_maior: 'Recebeu o marco maior',
  nao_publicada: 'Página despublicada',
  pagina_bloqueada: 'Página fora do ar',
  conta_inativa: 'Conta suspensa',
  email_nao_confirmado: 'E-mail não confirmado',
  parou_de_receber: 'Parou de receber',
}

/** O que aconteceu com o e-mail de um marco, em poucas palavras. */
export function milestoneLabel(m: AdminMilestone): string {
  if (!m.reached) return 'Ainda não chegou'
  if (m.status === 'sent') return `Enviado em ${formatDateTime(m.sent_at)}`
  if (m.status === 'failed') return 'O envio falhou'
  if (m.status === 'due') return 'Na fila de envio'
  if (m.status === 'skipped') return milestoneSkipLabel[m.reason ?? ''] ?? 'Não enviado'
  return 'Você decide'
}

// ---- Ofertas (/admin/ofertas) ----
export const offerStatusLabel: Record<AdminOfferStatus, string> = {
  shown: 'Vendo agora',
  expired: 'Não resgatou',
  redeemed: 'Resgatou, falta pagar',
  lost: 'Resgatou e não pagou',
  used: 'Assinou',
}

export const offerStatusColor: Record<AdminOfferStatus, 'neutral' | 'primary' | 'warning' | 'success'> = {
  shown: 'primary',
  expired: 'neutral',
  redeemed: 'warning',
  lost: 'neutral',
  used: 'success',
}

// ---- Convites (/admin/convites) ----
// Para uma opção nova: inclua aqui e no Literal do back (src/invite/schemas).
export const inviteAreaLabel: Record<InviteArea, string> = {
  gamer: 'Jogos',
  premium: 'Premium',
  general: 'Geral',
}

export const inviteGoalLabel: Record<InviteGoal, string> = {
  use: 'Usar',
  promote: 'Divulgar',
  ambassador: 'Embaixador',
}

export const inviteGoalBadgeColor: Record<InviteGoal, 'neutral' | 'primary' | 'warning'> = {
  use: 'neutral',
  promote: 'primary',
  ambassador: 'warning',
}

export const inviteTargetLabel: Record<InviteTarget, string> = {
  register: 'Cadastro',
  gamer: 'Página gamer',
  home: 'Página inicial',
}

export const inviteVariables = ['{nome}', '{cupom}', '{desconto}', '{link}'] as const

// ---- Pessoas cadastradas pelo admin ----
export const accessStatusLabel: Record<AccessStatus, string> = {
  not_sent: 'Acesso não enviado',
  sent: 'Acesso enviado',
  entered: 'Já entrou',
}

export const accessStatusColor: Record<AccessStatus, 'warning' | 'primary' | 'success'> = {
  not_sent: 'warning',
  sent: 'primary',
  entered: 'success',
}

export const pageEditLabel: Record<PageEdit['action'], string> = {
  create: 'Criou a página',
  edit: 'Editou',
  publish: 'Publicou',
  unpublish: 'Despublicou',
  restore: 'Restaurou uma versão',
}
