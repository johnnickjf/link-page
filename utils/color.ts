/** Contas de cor usadas pelos temas, combinações e fundos prontos. */

/** #rgb/#rrggbb -> [r,g,b] (0-255). Null se não for hex válido. */
export function hexToRgb(hex: string): [number, number, number] | null {
  const h = hex.replace('#', '')
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(h)) return null
  const full = h.length === 3 ? h.replace(/./g, (c) => c + c) : h
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number]
}

/** Preto ou branco — o que for mais legível sobre a cor dada (fórmula YIQ). */
export function readableOn(bg: string): string {
  const rgb = hexToRgb(bg)
  if (!rgb) return '#ffffff'
  const yiq = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000
  return yiq >= 150 ? '#111827' : '#ffffff'
}

/** Converte hex em rgba() com a opacidade dada (p/ texto secundário). */
export function withAlpha(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

function luminance(hex: string): number {
  const [r, g, b] = (hexToRgb(hex) ?? [0, 0, 0]).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Contraste WCAG entre duas cores hex (1 a 21). Texto normal pede 4.5. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}
