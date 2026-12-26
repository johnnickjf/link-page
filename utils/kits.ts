import type { Theme } from '~/types/api'

/**
 * Combinações prontas: um toque escolhe fundo, cor e formato dos botões. Servem em
 * qualquer tema e plano, porque só usam fundos do Free, e a cor do texto vem do próprio
 * fundo (ver useTemplateLayout). O teste e2e/looks.spec.ts confere o contraste de cada uma
 * nos 14 temas.
 */
export interface Kit {
  id: string
  name: string
  background: string
  style: NonNullable<Theme['button_style']>
  button: string
  text: string
}

export const KITS: Kit[] = [
  { id: 'doce', name: 'Doce', background: 'confete', style: 'pill', button: '#c2296b', text: '#ffffff' },
  { id: 'lilas', name: 'Lilás', background: 'geometrico', style: 'rounded', button: '#6f3ce0', text: '#ffffff' },
  { id: 'pessego', name: 'Pêssego', background: 'bolinhas', style: 'pill', button: '#b9410e', text: '#ffffff' },
  { id: 'praia', name: 'Praia', background: 'ondas', style: 'pill', button: '#0b6477', text: '#ffffff' },
  { id: 'mata', name: 'Mata', background: 'relevo', style: 'rounded', button: '#2c6a3c', text: '#ffffff' },
  { id: 'corporativo', name: 'Corporativo', background: 'executivo', style: 'square', button: '#f4f7fc', text: '#0f1b30' },
  { id: 'grafite', name: 'Grafite e ouro', background: 'carbono', style: 'rounded', button: '#e3b54f', text: '#1b1406' },
  { id: 'fim-de-tarde', name: 'Fim de tarde', background: 'por-do-sol', style: 'pill', button: '#ffdba6', text: '#4a1a3f' },
  { id: 'luar', name: 'Luar', background: 'noite', style: 'rounded', button: '#f3e9c6', text: '#1a2252' },
  { id: 'hacker', name: 'Hacker', background: 'codigo', style: 'square', button: '#2bd672', text: '#02140a' },
  { id: 'arena', name: 'Arena', background: 'arena', style: 'square', button: '#4de3ff', text: '#0b0620' },
]

/** Campos que uma combinação controla. O resto do tema (fonte, foto, nível…) fica. */
const KIT_FIELDS = [
  'button_style', 'button_color', 'button_text_color', 'text_color',
  'background_type', 'background_preset', 'background_value',
  'background_from', 'background_to', 'background_direction',
] as const

function without(theme: Theme, fields: readonly string[]): Theme {
  return Object.fromEntries(Object.entries(theme).filter(([key]) => !fields.includes(key)))
}

/** O tema com a combinação aplicada; `null` volta às cores originais do template. */
export function applyKit(theme: Theme, kit: Kit | null): Theme {
  const rest = without(theme, KIT_FIELDS)
  if (!kit) return rest
  return {
    ...rest,
    button_style: kit.style,
    button_color: kit.button,
    button_text_color: kit.text,
    background_type: 'preset',
    background_preset: kit.background,
  }
}

/** Qual combinação está em uso ('' = original do tema; null = cores próprias). */
export function activeKit(theme: Theme): string | null {
  if (KIT_FIELDS.every((f) => theme[f] === undefined || theme[f] === null)) return ''
  const found = KITS.find(
    (k) => theme.background_type === 'preset'
      && theme.background_preset === k.background
      && theme.button_color?.toLowerCase() === k.button
      && theme.button_text_color?.toLowerCase() === k.text
      && !theme.text_color,
  )
  return found?.id ?? null
}

/**
 * O tema com um fundo pronto (`null` = fundo do template). A cor de texto escolhida à mão
 * só sai se fosse ficar ilegível no fundo novo.
 */
export function applyBackground(theme: Theme, preset: BackgroundPreset | null): Theme {
  const next = without(theme, KIT_FIELDS.filter((f) => f.startsWith('background_')))
  if (!preset) return next
  if (next.text_color && contrastRatio(next.text_color, preset.base) < 4.5) delete next.text_color
  return { ...next, background_type: 'preset', background_preset: preset.id }
}
