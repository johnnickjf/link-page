import type { Template, Theme } from '~/types/api'
import { backgroundPreset } from './backgrounds'
import { templateLook, type PlanId } from './looks'
import { templateName } from './templates'

/** Visual da página: o tema (layout) e as cores, fundo, fonte e foto por cima dele. */
export interface Look {
  template: string
  theme: Theme
}

export interface PaidItem {
  key: 'template' | 'background' | 'font' | 'branding'
  label: string
  plan: Exclude<PlanId, 'free'>
}

const BACKGROUND_KEYS = [
  'background_type', 'background_preset', 'background_value',
  'background_from', 'background_to', 'background_direction',
] as const

/**
 * O que a pessoa escolheu e o plano dela não inclui. São as mesmas regras do backend
 * (page_service.py), que continua sendo quem decide: ali, um tema pago é recusado e o
 * resto é descartado sem aviso. Esta lista existe para avisar antes.
 */
export function paidItems(
  look: Look,
  saved: Look,
  can: (feature: string) => boolean,
  templates: Template[],
): PaidItem[] {
  const items: PaidItem[] = []
  const paid = (plan: PlanId): PaidItem['plan'] => (plan === 'gamer' ? 'gamer' : 'premium')

  // Tema que já estava salvo não volta a ser conferido (o plano pode ter mudado depois).
  if (look.template !== saved.template && !can(`template:${look.template}`)) {
    const found = templates.find((t) => t.id === look.template)
    items.push({
      key: 'template',
      label: `Tema ${found?.name ?? templateName(look.template)}`,
      plan: paid(found ? templateLook(found).plan : 'premium'),
    })
  }

  const preset = backgroundPreset(look.theme)
  if (preset) {
    if (!can(`background:${preset.id}`)) {
      items.push({ key: 'background', label: `Fundo ${preset.name}`, plan: paid(preset.plan) })
    }
  } else if (look.theme.background_type && !can('custom_background')) {
    items.push({ key: 'background', label: 'Fundo criado por você', plan: 'premium' })
  }
  if (look.theme.font && !can('custom_font')) {
    items.push({ key: 'font', label: `Fonte ${look.theme.font}`, plan: 'premium' })
  }
  if (look.theme.hide_branding && !can('hide_branding')) {
    items.push({ key: 'branding', label: 'Página sem "Criado por LinkLand"', plan: 'gamer' })
  }
  return items
}

/** O plano mais barato que cobre tudo o que foi escolhido. */
export function planFor(items: PaidItem[]): PaidItem['plan'] {
  return items.some((i) => i.plan === 'premium') ? 'premium' : 'gamer'
}

/**
 * O mesmo visual sem o que é de outro plano. Cada item volta ao que estava salvo, se isso
 * for do plano da pessoa, ou ao padrão do tema.
 */
export function withoutPaid(
  look: Look,
  saved: Look,
  items: PaidItem[],
  can: (feature: string) => boolean,
): Look {
  const has = (key: PaidItem['key']) => items.some((i) => i.key === key)
  let theme: Theme = { ...look.theme }
  if (has('background')) {
    const back = Object.fromEntries(
      BACKGROUND_KEYS.filter((k) => saved.theme[k] !== undefined).map((k) => [k, saved.theme[k]]),
    )
    const rest = Object.fromEntries(
      Object.entries(theme).filter(([k]) => !(BACKGROUND_KEYS as readonly string[]).includes(k)),
    )
    const restored: Theme = { ...rest, ...back }
    const stillPaid = paidItems({ template: saved.template, theme: restored }, saved, can, [])
      .some((i) => i.key === 'background')
    theme = stillPaid ? rest : restored
  }
  if (has('font')) delete theme.font
  if (has('branding')) delete theme.hide_branding
  return { template: has('template') ? saved.template : look.template, theme }
}
