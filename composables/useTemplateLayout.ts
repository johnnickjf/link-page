import type { PublicBlock, Theme } from '~/types/api'

interface TemplateInput {
  templateId?: string
  blocks: PublicBlock[]
  theme?: Theme | null
  title: string
}

const RADIUS: Record<string, string> = {
  rounded: '0.9rem',
  square: '0.375rem',
  pill: '9999px',
}

// Fonte que desenha as letras acima do meio da linha: quanto descer, no texto dos
// botões e das abas. As outras do editor já ficam centralizadas.
const TEXT_SHIFT: Record<string, string> = {
  'Josefin Sans': '0.1em',
}

const JUSTIFY_MAP: Record<string, string> = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
}

/** Monta o `background` CSS a partir do theme (cor / gradiente / imagem). */
function backgroundCss(t: Theme): string | undefined {
  if (t.background_type === 'color' && t.background_value) {
    return t.background_value
  }
  if (t.background_type === 'gradient' && t.background_from && t.background_to) {
    return `linear-gradient(${t.background_direction || '135deg'}, ${t.background_from}, ${t.background_to})`
  }
  if (t.background_type === 'image' && t.background_value) {
    return `url("${t.background_value}") center / cover no-repeat`
  }
  return undefined
}

/**
 * Lógica compartilhada por todos os templates: ordena blocos, agrupa redes,
 * isola o WhatsApp, e converte o `theme` em variáveis CSS (`--lp-*`) aplicadas
 * POR CIMA dos defaults do template. Cada template cuida só da identidade visual.
 */
export function useTemplateLayout(props: TemplateInput, defaultAccent = '#4f46e5') {
  const sorted = computed(() =>
    [...props.blocks].sort((a, b) => a.position - b.position),
  )

  const inlineBlocks = computed(() =>
    // Redes viram linha de ícones e o WhatsApp, botão flutuante; o resto entra
    // na coluna principal. BlockRenderer ignora tipos que não conhece.
    sorted.value.filter((b) => b.type !== 'social' && b.type !== 'whatsapp'),
  )

  const socialBlocks = computed(() =>
    sorted.value.filter(
      (b): b is Extract<PublicBlock, { type: 'social' }> => b.type === 'social',
    ),
  )

  const whatsapp = computed(() =>
    sorted.value.find(
      (b): b is Extract<PublicBlock, { type: 'whatsapp' }> =>
        b.type === 'whatsapp',
    ),
  )

  const accent = computed(() => props.theme?.button_color || defaultAccent)
  /** 'fixed' = ícone destacado no início do botão, texto alinha independente. */
  const iconMode = computed(() =>
    props.theme?.button_icon_position === 'fixed' ? 'fixed' : 'inline',
  )
  /** Texto sobre a cor de destaque: o que der mais contraste. */
  const accentText = computed(() =>
    contrastRatio(accent.value, '#111827') >= contrastRatio(accent.value, '#ffffff') ? '#111827' : '#ffffff',
  )
  const initials = computed(
    () => props.title?.trim().charAt(0).toUpperCase() || '?',
  )
  /** Fundo pronto escolhido (null = o fundo de sempre, nada muda). */
  const background = computed(() => backgroundPreset(props.theme))
  /** O botão tem cor própria: o hover do template não pode trocar o fundo dele. */
  const ownButton = computed(
    () => Boolean(props.theme?.button_color)
      || Boolean(background.value && TRANSLUCENT_TEMPLATES.has(props.templateId ?? '')),
  )

  const showBranding = computed(() => !props.theme?.hide_branding)

  const themeFont = computed(() => props.theme?.font ?? null)
  useHead(computed(() => ({
    link: themeFont.value
      ? [{
          rel: 'stylesheet',
          href: `https://fonts.googleapis.com/css2?family=${encodeURIComponent(themeFont.value!)}:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap`,
        }]
      : [],
  })))

  /** Overrides do theme (sobre os defaults do template). */
  const rootStyle = computed<Record<string, string>>(() => {
    const t = props.theme
    const style: Record<string, string> = { '--lp-accent': accent.value, '--lp-accent-fg': accentText.value }
    if (!t) return style
    if (t.button_color) {
      style['--lp-link-bg'] = t.button_color
      // Sem cor de texto explícita, escolhe preto/branco legível sobre o
      // botão — evita, p.ex., o Pixel herdar o accent (= cor do botão) como
      // cor do texto e sumir com o label.
      if (!t.button_text_color) {
        style['--lp-link-fg'] = readableOn(t.button_color)
      }
      // Ícones de redes sociais acompanham a cor do botão (também são botões).
      style['--lp-social-fg'] = t.button_color
    }
    if (t.button_text_color) {
      style['--lp-link-fg'] = t.button_text_color
      if (t.button_color) style['--lp-accent-fg'] = t.button_text_color
    }
    if (t.button_text_align) {
      // Modo inline: alinha o grupo ícone+texto (justify-content). Modo
      // fixed: só o texto alinha (text-align), o ícone já está fixo à
      // esquerda — os dois casos consomem a mesma escolha do usuário.
      style['--lp-link-justify'] = JUSTIFY_MAP[t.button_text_align] || 'center'
      style['--lp-link-text-align'] = t.button_text_align
    }
    if (t.button_style && RADIUS[t.button_style]) {
      style['--lp-link-radius'] = RADIUS[t.button_style]
    }
    if (t.text_color) {
      style['--lp-text'] = t.text_color
      // A bio e textos secundários (--lp-muted) seguem a cor escolhida,
      // atenuada — antes o override só afetava título/rodapé.
      style['--lp-muted'] = withAlpha(t.text_color, 0.72)
    }
    const bg = backgroundCss(t)
    if (bg) style.background = bg
    if (background.value) Object.assign(style, presetStyle(background.value, t))
    if (t.font) {
      style.fontFamily = `"${t.font}", ui-sans-serif, system-ui, sans-serif`
      if (TEXT_SHIFT[t.font]) style['--lp-text-shift'] = TEXT_SHIFT[t.font]!
    }
    return style
  })

  /** O que muda nas cores para tudo continuar legível sobre um fundo pronto. */
  function presetStyle(preset: BackgroundPreset, t: Theme): Record<string, string> {
    const style: Record<string, string> = { background: preset.base }
    if (!t.text_color) {
      style['--lp-text'] = preset.ink
      style['--lp-muted'] = preset.muted
    }
    const text = t.text_color ?? preset.ink
    if (t.button_color) {
      // Contorno no tom do próprio botão, em vez do cinza pensado para outro fundo.
      style['--lp-link-border'] = `color-mix(in srgb, ${t.button_color} 78%, ${readableOn(t.button_color)})`
      style['--lp-initials-fg'] = readableOn(t.button_color)
      if (contrastRatio(t.button_color, preset.base) < 3) style['--lp-social-fg'] = text
    } else if (ownButton.value) {
      style['--lp-link-bg'] = preset.surface
      style['--lp-link-fg'] = t.button_text_color ?? preset.ink
    }
    // Exigência maior que a mínima: o rodapé pode cair na parte mais forte do desenho.
    if (contrastRatio(accent.value, preset.base) < 7) style['--lp-badge-accent'] = text
    return style
  }

  return {
    background,
    ownButton,
    sorted,
    inlineBlocks,
    socialBlocks,
    whatsapp,
    accent,
    iconMode,
    initials,
    showBranding,
    rootStyle,
  }
}
