import type { LookCategory } from './looks'

/**
 * Fundos prontos: os dados que todo mundo precisa (nome, plano e cores de texto que
 * leem bem por cima). Os ids são os mesmos do backend (background_service.py).
 *
 * O desenho fica à parte, em `utils/backgroundArt.ts` (CSS/SVG) e em
 * `utils/backgroundPainters.ts` (canvas), para a página que não usa fundo pronto não
 * baixar nada disso.
 */
export interface BackgroundPreset {
  id: string
  name: string
  /** Plano que libera. Os estáticos são de todos; os animados são pagos. */
  plan: 'free' | 'gamer' | 'premium'
  /** Outras categorias da aba Visual em que ele aparece, além da do plano. */
  also?: LookCategory[]
  animated: boolean
  tone: 'light' | 'dark'
  /** Cor de base: aparece antes do desenho e onde ele não chega. */
  base: string
  /** Título e textos. */
  ink: string
  /** Bio e textos secundários. */
  muted: string
  /** Botões e cartões quando os do tema são translúcidos e sumiriam no desenho. */
  surface: string
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  { id: 'bolinhas', name: 'Bolinhas', plan: 'free', also: ['professions'], animated: false, tone: 'light', base: '#fcf6ea', ink: '#2a2030', muted: '#554a57', surface: '#ffffff' },
  { id: 'confete', name: 'Confete', plan: 'free', also: ['professions'], animated: false, tone: 'light', base: '#fff9fc', ink: '#2b1838', muted: '#5a4867', surface: '#ffffff' },
  { id: 'ondas', name: 'Ondas', plan: 'free', animated: false, tone: 'light', base: '#eef9fa', ink: '#0b3440', muted: '#24515d', surface: '#ffffff' },
  { id: 'geometrico', name: 'Geométrico', plan: 'free', also: ['professions'], animated: false, tone: 'light', base: '#f7f2ff', ink: '#2a1650', muted: '#53407a', surface: '#ffffff' },
  { id: 'relevo', name: 'Relevo', plan: 'free', also: ['professions'], animated: false, tone: 'light', base: '#eff5ec', ink: '#1c3324', muted: '#435a4a', surface: '#ffffff' },
  { id: 'executivo', name: 'Executivo', plan: 'free', also: ['professions'], animated: false, tone: 'dark', base: '#0f1b30', ink: '#f4f7fc', muted: '#b9c5d9', surface: '#1a2943' },
  { id: 'carbono', name: 'Carbono', plan: 'free', also: ['professions', 'gamer'], animated: false, tone: 'dark', base: '#141518', ink: '#f7f7f8', muted: '#bcbdc4', surface: '#24262b' },
  { id: 'por-do-sol', name: 'Pôr do sol', plan: 'free', animated: false, tone: 'dark', base: '#7a2a63', ink: '#fff8f1', muted: '#fde0d3', surface: '#4a1a52' },
  { id: 'noite', name: 'Noite estrelada', plan: 'free', also: ['gamer'], animated: false, tone: 'dark', base: '#0c1233', ink: '#f5f6ff', muted: '#bfc6ea', surface: '#1a2252' },
  { id: 'codigo', name: 'Código', plan: 'free', also: ['gamer'], animated: false, tone: 'dark', base: '#030a06', ink: '#dcffe8', muted: '#9fdcb5', surface: '#0c1f14' },
  { id: 'arena', name: 'Arena', plan: 'free', also: ['gamer'], animated: false, tone: 'dark', base: '#0d0820', ink: '#f7f3ff', muted: '#c5b8e8', surface: '#1d1440' },

  { id: 'chuva-codigo', name: 'Chuva de código', plan: 'gamer', animated: true, tone: 'dark', base: '#020805', ink: '#e2ffec', muted: '#a8e3bd', surface: '#0c1f14' },
  { id: 'grade-neon', name: 'Grade neon', plan: 'gamer', animated: true, tone: 'dark', base: '#0f0427', ink: '#ffffff', muted: '#dccbf7', surface: '#241046' },
  { id: 'hiperespaco', name: 'Hiperespaço', plan: 'gamer', animated: true, tone: 'dark', base: '#04050f', ink: '#ffffff', muted: '#c3c9ea', surface: '#151a38' },
  { id: 'brasas', name: 'Brasas', plan: 'gamer', animated: true, tone: 'dark', base: '#140705', ink: '#fff6ee', muted: '#eac9b6', surface: '#33150d' },

  { id: 'aurora-viva', name: 'Aurora viva', plan: 'premium', also: ['professions'], animated: true, tone: 'dark', base: '#071021', ink: '#f6fbff', muted: '#dbe7f5', surface: '#14243d' },
  { id: 'mare', name: 'Maré', plan: 'premium', also: ['professions'], animated: true, tone: 'light', base: '#eaf7fc', ink: '#08303f', muted: '#1f4c5c', surface: '#ffffff' },
  { id: 'bolhas', name: 'Bolhas', plan: 'premium', also: ['professions'], animated: true, tone: 'light', base: '#fdeef7', ink: '#3a1547', muted: '#64406f', surface: '#ffffff' },
  { id: 'conexoes', name: 'Conexões', plan: 'premium', also: ['professions'], animated: true, tone: 'dark', base: '#0a1322', ink: '#f3f8ff', muted: '#b4c4dc', surface: '#16243a' },
]

const BY_ID = new Map(BACKGROUND_PRESETS.map((b) => [b.id, b]))

/** O fundo pronto escolhido no tema, ou null (cor, gradiente, imagem ou nenhum). */
export function backgroundPreset(theme?: { background_type?: string; background_preset?: string } | null): BackgroundPreset | null {
  if (theme?.background_type !== 'preset' || !theme.background_preset) return null
  return BY_ID.get(theme.background_preset) ?? null
}
