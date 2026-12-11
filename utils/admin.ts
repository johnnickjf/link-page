import type { InviteArea, InviteGoal, InviteTarget, Plan, SupportStatus, SupportType } from '~/types/api'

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
  open: 'Aberta',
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
