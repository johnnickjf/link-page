import type { Template } from '~/types/api'

/**
 * Categorias da aba Visual. Todo item entra na categoria do próprio plano e pode aparecer
 * em outras, listadas em `also` no catálogo dele (utils/backgrounds.ts, utils/kits.ts e
 * TEMPLATE_ALSO abaixo). Categoria nova = uma linha em LOOK_CATEGORIES.
 */
export type PlanId = 'free' | 'gamer' | 'premium'
export type LookCategory = 'standard' | 'professions' | 'premium' | 'gamer'
/** O que o filtro mostra: uma categoria ou tudo junto. */
export type LookFilter = LookCategory | 'all'

export interface LookItem {
  plan: PlanId
  also?: LookCategory[]
}

/** Na ordem em que aparecem e em que o botão do fim da seção avança. */
export const LOOK_CATEGORIES: { id: LookCategory, label: string, next: string }[] = [
  { id: 'standard', label: 'Padrão', next: 'Ver padrões' },
  { id: 'professions', label: 'Profissões', next: 'Ver profissões' },
  { id: 'premium', label: 'Premium', next: 'Ver Premium' },
  { id: 'gamer', label: 'Gamer', next: 'Ver Gamer' },
]

const HOME: Record<PlanId, LookCategory> = { free: 'standard', premium: 'premium', gamer: 'gamer' }

/** Temas que também aparecem fora da categoria do plano deles. */
const TEMPLATE_ALSO: Record<string, LookCategory[]> = {
  arcade: ['gamer'],
  minimal: ['professions'],
  classic: ['professions'],
  dark: ['professions'],
  aurora: ['professions'],
  neon: ['professions'],
  gradient: ['professions'],
  noir: ['professions'],
}

export function templateLook(t: Pick<Template, 'id' | 'plan' | 'premium'>): LookItem {
  const plan = t.plan === 'gamer' || t.plan === 'premium' ? t.plan : t.premium ? 'premium' : 'free'
  return { plan, also: TEMPLATE_ALSO[t.id] }
}

export function lookCategories(item: LookItem): LookCategory[] {
  return [HOME[item.plan], ...(item.also ?? [])]
}

export function matchesLook(item: LookItem, filter: LookFilter): boolean {
  return filter === 'all' || lookCategories(item).includes(filter)
}

/** Categoria em que a tela abre: a do plano da pessoa. */
export function lookForPlan(plan: string | undefined, isSuperadmin = false): LookCategory {
  if (isSuperadmin) return 'premium'
  return HOME[plan as PlanId] ?? 'standard'
}

export function nextLook(current: LookCategory): (typeof LOOK_CATEGORIES)[number] {
  const i = LOOK_CATEGORIES.findIndex((c) => c.id === current)
  return LOOK_CATEGORIES[(i + 1) % LOOK_CATEGORIES.length]!
}

export function lookLabel(id: LookCategory): string {
  return LOOK_CATEGORIES.find((c) => c.id === id)?.label ?? ''
}
