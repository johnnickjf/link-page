import type { Theme } from '~/types/api'
import { BACKGROUND_PRESETS, type BackgroundPreset } from './backgrounds'
import type { LookCategory, LookItem } from './looks'

/**
 * Combinações prontas: um toque escolhe fundo, cor e formato dos botões. Servem em
 * qualquer tema, e a cor do texto vem do próprio fundo (ver useTemplateLayout). O plano de
 * cada uma é o do fundo que ela usa. O teste e2e/looks.spec.ts confere o contraste de cada
 * uma nos 14 temas.
 */
export interface Kit {
  id: string
  name: string
  background: string
  style: NonNullable<Theme['button_style']>
  button: string
  text: string
  /** Outras categorias da aba Visual em que ela aparece, além da do plano. */
  also?: LookCategory[]
}

export const KITS: Kit[] = [
  { id: 'doce', name: 'Doce', background: 'confete', style: 'pill', button: '#c2296b', text: '#ffffff', also: ['professions'] },
  { id: 'lilas', name: 'Lilás', background: 'geometrico', style: 'rounded', button: '#6f3ce0', text: '#ffffff', also: ['professions'] },
  { id: 'pessego', name: 'Pêssego', background: 'bolinhas', style: 'pill', button: '#b9410e', text: '#ffffff', also: ['professions'] },
  { id: 'praia', name: 'Praia', background: 'ondas', style: 'pill', button: '#0b6477', text: '#ffffff' },
  { id: 'mata', name: 'Mata', background: 'relevo', style: 'rounded', button: '#2c6a3c', text: '#ffffff', also: ['professions'] },
  { id: 'corporativo', name: 'Corporativo', background: 'executivo', style: 'square', button: '#f4f7fc', text: '#0f1b30', also: ['professions'] },
  { id: 'grafite', name: 'Grafite e ouro', background: 'carbono', style: 'rounded', button: '#e3b54f', text: '#1b1406', also: ['professions'] },
  { id: 'fim-de-tarde', name: 'Fim de tarde', background: 'por-do-sol', style: 'pill', button: '#ffdba6', text: '#4a1a3f', also: ['professions'] },
  { id: 'luar', name: 'Luar', background: 'noite', style: 'rounded', button: '#f3e9c6', text: '#1a2252', also: ['professions'] },
  { id: 'hacker', name: 'Hacker', background: 'codigo', style: 'square', button: '#2bd672', text: '#02140a', also: ['gamer'] },
  { id: 'arena', name: 'Arena', background: 'arena', style: 'square', button: '#4de3ff', text: '#0b0620', also: ['gamer'] },

  { id: 'boreal', name: 'Boreal', background: 'aurora-viva', style: 'pill', button: '#7ef0c5', text: '#052019', also: ['professions'] },
  { id: 'violeta', name: 'Violeta', background: 'aurora-viva', style: 'rounded', button: '#c9b5ff', text: '#1b1140', also: ['professions'] },
  { id: 'brisa', name: 'Brisa', background: 'mare', style: 'pill', button: '#0b6477', text: '#ffffff', also: ['professions'] },
  { id: 'coral', name: 'Coral', background: 'mare', style: 'rounded', button: '#b4382a', text: '#ffffff', also: ['professions'] },
  { id: 'chiclete', name: 'Chiclete', background: 'bolhas', style: 'pill', button: '#a21d6e', text: '#ffffff', also: ['professions'] },
  { id: 'rede', name: 'Rede azul', background: 'conexoes', style: 'rounded', button: '#5fd0ff', text: '#04202f', also: ['professions'] },
  { id: 'marfim', name: 'Marfim', background: 'conexoes', style: 'square', button: '#f5efe0', text: '#1b1a16' },

  { id: 'sistema', name: 'Sistema', background: 'chuva-codigo', style: 'square', button: '#39ff88', text: '#02140a' },
  { id: 'fosforo', name: 'Fósforo', background: 'chuva-codigo', style: 'square', button: '#ffc94d', text: '#1c1200' },
  { id: 'synthwave', name: 'Synthwave', background: 'grade-neon', style: 'rounded', button: '#ff5fcf', text: '#25021c' },
  { id: 'orbita', name: 'Órbita', background: 'hiperespaco', style: 'pill', button: '#c9d4ff', text: '#0d1230' },
  { id: 'forja', name: 'Forja', background: 'brasas', style: 'square', button: '#ff8a3c', text: '#2a0d00' },
]

/** Plano e categorias da combinação (o plano vem do fundo). */
export function kitLook(kit: Kit): LookItem {
  const plan = BACKGROUND_PRESETS.find((b) => b.id === kit.background)?.plan ?? 'free'
  return { plan, also: kit.also }
}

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
