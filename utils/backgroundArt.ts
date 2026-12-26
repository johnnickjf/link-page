/**
 * Desenho dos fundos prontos, em CSS e SVG embutido (nenhuma imagem para baixar).
 *
 * - `fill`: estampa que se repete pela página inteira;
 * - `scene`: composição do tamanho da tela, que fica parada enquanto a página rola;
 * - `thumb`: só para a miniatura do editor (os animados são desenhados em canvas).
 *
 * Importado só por PageBackground.vue e pelo seletor do editor.
 */
export interface BackgroundArt {
  fill?: string
  scene?: string
  thumb?: string
}

function svg(w: number, h: number, body: string, attrs = ''): string {
  const xml = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' ${attrs}>${body}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(xml).replace(/'/g, '%27')}")`
}

/** Sorteio com semente: o desenho sai igual no servidor e no navegador. */
function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

function confetti(size = 288): string {
  const rand = seeded(11)
  const colors = ['#fbd0e4', '#ddd2ff', '#ffe6b0', '#c4ecdf', '#cfe2ff']
  let body = ''
  // Uma peça por casa de uma grade 6x6: espalhado, mas sem buraco nem amontoado.
  for (let i = 0; i < 36; i++) {
    const x = Math.round((i % 6) * 48 + 12 + rand() * 24)
    const y = Math.round(Math.floor(i / 6) * 48 + 12 + rand() * 24)
    const color = colors[Math.floor(rand() * colors.length)]
    const turn = Math.round(rand() * 180)
    const kind = i % 3
    if (kind === 0) body += `<circle cx='${x}' cy='${y}' r='4.5' fill='${color}'/>`
    else if (kind === 1) body += `<rect x='${x - 7}' y='${y - 3}' width='14' height='6' rx='3' fill='${color}' transform='rotate(${turn} ${x} ${y})'/>`
    else body += `<path d='M${x - 8} ${y}q4 -8 8 0t8 0' fill='none' stroke='${color}' stroke-width='3.5' stroke-linecap='round' transform='rotate(${turn} ${x} ${y})'/>`
  }
  return `${svg(288, 288, body)} 50% 0 / ${size}px`
}

function quarterTiles(size = 360): string {
  const rand = seeded(5)
  const tints = ['#ebe0ff', '#ffe1ee', '#e0e9ff', '#ffecd9', '#e3dcff']
  const S = 72
  let body = ''
  for (let i = 0; i < 25; i++) {
    const x = (i % 5) * S
    const y = Math.floor(i / 5) * S
    const tint = tints[Math.floor(rand() * tints.length)]
    const kind = Math.floor(rand() * 6)
    const corner = [`M${x} ${y}h${S}a${S} ${S} 0 0 1 -${S} ${S}z`, `M${x + S} ${y}v${S}a${S} ${S} 0 0 1 -${S} -${S}z`, `M${x + S} ${y + S}h-${S}a${S} ${S} 0 0 1 ${S} -${S}z`, `M${x} ${y + S}v-${S}a${S} ${S} 0 0 1 ${S} ${S}z`]
    if (kind < 4) body += `<path d='${corner[kind]}' fill='${tint}'/>`
    else if (kind === 4) body += `<circle cx='${x + S / 2}' cy='${y + S / 2}' r='${S / 4}' fill='${tint}'/>`
  }
  return `${svg(360, 360, body)} 50% 0 / ${size}px`
}

/** Curvas de nível: anéis em volta de alguns morros, com a mesma ondulação. */
function contours(size = 'max(1440px, 100%, 148vh)'): string {
  const hills = [
    { x: 560, y: 190, rings: 8, phase: 0.4 },
    { x: 890, y: 760, rings: 10, phase: 2.1 },
    { x: 180, y: 640, rings: 8, phase: 3.4 },
    { x: 1270, y: 240, rings: 8, phase: 5.2 },
  ]
  const N = 14
  let body = ''
  for (const hill of hills) {
    for (let k = 1; k <= hill.rings; k++) {
      const pts = Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2
        const r = k * 31 * (1 + 0.17 * Math.sin(a * 3 + hill.phase) + 0.09 * Math.sin(a * 2 - hill.phase + k * 0.22))
        return [hill.x + Math.cos(a) * r, hill.y + Math.sin(a) * r * 0.88] as const
      })
      // Curva suave: cada ponto puxa a linha que passa pelos meios dos lados.
      const mid = (i: number) => {
        const [a, b] = [pts[i % N]!, pts[(i + 1) % N]!]
        return `${Math.round((a[0] + b[0]) / 2)} ${Math.round((a[1] + b[1]) / 2)}`
      }
      const curve = pts.map((_, i) => `Q${Math.round(pts[(i + 1) % N]![0])} ${Math.round(pts[(i + 1) % N]![1])} ${mid(i + 1)}`)
      body += `<path d='M${mid(0)}${curve.join('')}z'${k % 4 === 0 ? ` stroke-width='2'` : ''}/>`
    }
  }
  return `${svg(1440, 1000, `<g fill='none' stroke='#cbdcc6' stroke-width='1.2'>${body}</g>`)} 50% 0 / ${size} auto no-repeat`
}

function stars(seed: number, count: number, w: number, h: number, color = '#fff'): string {
  const rand = seeded(seed)
  let body = ''
  for (let i = 0; i < count; i++) {
    const r = (0.5 + rand() * 1).toFixed(1)
    body += `<circle cx='${Math.round(rand() * w)}' cy='${Math.round(rand() * h)}' r='${r}' opacity='${(0.35 + rand() * 0.6).toFixed(2)}'/>`
  }
  return svg(w, h, `<g fill='${color}'>${body}</g>`)
}

function codeColumns(seed: number, peak: number): string {
  const rand = seeded(seed)
  const glyphs = '01<>{}[]/=+*#$%&;:?47ZXKHN'
  let body = ''
  for (let col = 0; col < 16; col++) {
    const length = 6 + Math.floor(rand() * 13)
    const start = Math.floor(rand() * 26)
    for (let i = 0; i < length; i++) {
      const row = (start + i) % 27
      // A cauda apaga e a ponta de baixo brilha, como na chuva de código.
      const alpha = (0.1 + (i / length) * peak).toFixed(2)
      const glyph = glyphs[Math.floor(rand() * glyphs.length)]!.replace('&', '&amp;').replace('<', '&lt;')
      body += `<text x='${col * 22 + 6}' y='${row * 18 + 15}' opacity='${alpha}'>${glyph}</text>`
    }
  }
  return svg(352, 486, `<g fill='#22c566' font-family='ui-monospace,Menlo,Consolas,monospace' font-size='15' font-weight='600'>${body}</g>`)
}

const hexGrid = svg(56, 97, `<path d='M28 1L55 16.5V47.5L28 63L1 47.5V16.5zM28 63V97M1 16.5V0M55 16.5V0' fill='none' stroke='#7c4dff' stroke-opacity='.2'/>`)

const wave = (color: string, d: string) =>
  svg(1200, 320, `<path d='${d}' fill='${color}'/>`, `preserveAspectRatio='none'`)

export const BACKGROUND_ART: Record<string, BackgroundArt> = {
  bolinhas: {
    fill: 'radial-gradient(circle, #ecdfc8 1.6px, transparent 2px) 50% 0 / 20px 20px',
    scene: [
      'radial-gradient(circle at -12px 30%, #c9b8ff 0 74px, transparent 75px)',
      'radial-gradient(circle at calc(100% + 18px) 13%, #ffc9b0 0 92px, transparent 93px)',
      'radial-gradient(circle at calc(100% - 4px) 74%, #b5e3d2 0 58px, transparent 59px)',
      'radial-gradient(circle at 10px 96%, #ffd3e4 0 104px, transparent 105px)',
    ].join(', '),
    thumb: 'radial-gradient(circle at 0 30%, #c9b8ff 0 16px, transparent 17px), radial-gradient(circle at 100% 10%, #ffc9b0 0 20px, transparent 21px), radial-gradient(circle at 100% 88%, #b5e3d2 0 13px, transparent 14px), radial-gradient(circle, #e6d6ba 1.2px, transparent 1.6px) 0 0 / 9px 9px',
  },
  confete: { fill: confetti(), thumb: confetti(110) },
  ondas: {
    scene: [
      `${wave('#a9dde2', 'M0 170C200 90 380 90 600 160S1000 250 1200 150V320H0z')} 0 100% / 100% 22vh no-repeat`,
      `${wave('#c4e9ec', 'M0 120C240 210 420 200 640 120S1020 40 1200 130V320H0z')} 0 100% / 100% 34vh no-repeat`,
      `${wave('#dbf2f4', 'M0 150C180 60 400 50 620 130S1040 220 1200 110V320H0z')} 0 100% / 100% 48vh no-repeat`,
      'radial-gradient(circle at 84% 9%, #ffe9b8 0 52px, transparent 53px)',
    ].join(', '),
    thumb: [
      `${wave('#8fd2da', 'M0 170C200 90 380 90 600 160S1000 250 1200 150V320H0z')} 0 100% / 100% 34% no-repeat`,
      `${wave('#b5e3e8', 'M0 120C240 210 420 200 640 120S1020 40 1200 130V320H0z')} 0 100% / 100% 52% no-repeat`,
      'radial-gradient(circle at 78% 20%, #ffe09a 0 9px, transparent 10px)',
    ].join(', '),
  },
  geometrico: { fill: quarterTiles(), thumb: quarterTiles(130) },
  relevo: { scene: contours(), thumb: contours('300px') },
  executivo: {
    fill: 'repeating-linear-gradient(135deg, rgb(255 255 255 / 0.028) 0 1px, transparent 1px 14px)',
    scene: 'linear-gradient(115deg, transparent 58%, rgb(96 140 210 / 0.13) 58% 74%, transparent 74%), linear-gradient(115deg, transparent 80%, rgb(96 140 210 / 0.2) 80%), radial-gradient(90% 60% at 20% 0%, rgb(66 104 170 / 0.4), transparent 70%)',
  },
  carbono: {
    fill: 'linear-gradient(27deg, #0c0d0f 5px, transparent 5px) 0 5px / 20px 20px, linear-gradient(207deg, #0c0d0f 5px, transparent 5px) 10px 0 / 20px 20px, linear-gradient(27deg, #1d1f23 5px, transparent 5px) 0 10px / 20px 20px, linear-gradient(207deg, #1d1f23 5px, transparent 5px) 10px 5px / 20px 20px, linear-gradient(90deg, #17181b 10px, transparent 10px) 0 0 / 20px 20px',
    scene: 'linear-gradient(160deg, rgb(255 255 255 / 0.1), transparent 38%)',
  },
  'por-do-sol': {
    scene: 'radial-gradient(circle at 50% 104%, rgb(255 150 90 / 0.2) 0 22vh, rgb(255 150 90 / 0.12) 22.2vh 34vh, rgb(255 150 90 / 0.07) 34.2vh 47vh, transparent 47.2vh), linear-gradient(180deg, #2b1150 0%, #5a1d66 36%, #842a5b 72%, #8a2c40 100%)',
    thumb: 'radial-gradient(circle at 50% 104%, rgb(255 200 130 / 0.75) 0 30%, rgb(255 170 110 / 0.3) 31% 48%, transparent 49%), linear-gradient(180deg, #2b1150, #96305f 68%, #a93f45)',
  },
  noite: {
    fill: `${stars(7, 70, 420, 620)} 50% 0 / 420px`,
    scene: 'radial-gradient(circle at calc(84% - 12px) calc(9% - 6px), #0c1233 0 25px, transparent 26px), radial-gradient(circle at 84% 9%, #f3e9c6 0 27px, rgb(243 233 198 / 0.16) 28px 48px, transparent 49px), linear-gradient(180deg, transparent 45%, rgb(72 62 160 / 0.42))',
    thumb: `radial-gradient(circle at calc(74% - 5px) calc(22% - 3px), #0c1233 0 8px, transparent 9px), radial-gradient(circle at 74% 22%, #f3e9c6 0 9px, transparent 10px), ${stars(3, 22, 90, 120)} 0 0 / 90px, linear-gradient(180deg, transparent 40%, rgb(72 62 160 / 0.6))`,
  },
  codigo: {
    fill: `${codeColumns(23, 0.36)} 50% 0 / 352px`,
    scene: 'radial-gradient(80% 50% at 50% 0%, rgb(34 197 102 / 0.14), transparent 75%)',
    thumb: `${codeColumns(23, 0.85)} 0 0 / 150px`,
  },
  arena: {
    fill: `${hexGrid} 50% 0 / 56px 97px`,
    scene: 'linear-gradient(118deg, rgb(0 229 255 / 0.16) 0 9%, transparent 9.2%), linear-gradient(118deg, transparent 88%, rgb(255 45 149 / 0.2) 88.2%), radial-gradient(70% 42% at 0% 0%, rgb(0 170 255 / 0.22), transparent 72%), radial-gradient(75% 45% at 100% 100%, rgb(255 45 149 / 0.24), transparent 72%)',
    thumb: `linear-gradient(118deg, rgb(0 229 255 / 0.4) 0 14%, transparent 14.5%), linear-gradient(118deg, transparent 84%, rgb(255 45 149 / 0.5) 84.5%), ${hexGrid} 50% 0 / 20px 35px`,
  },

  'chuva-codigo': {
    scene: 'radial-gradient(80% 50% at 50% 100%, rgb(34 197 102 / 0.14), transparent 75%)',
    thumb: `${codeColumns(41, 1)} 0 0 / 120px`,
  },
  'grade-neon': {
    scene: 'linear-gradient(180deg, #0f0427 0%, #2a0a52 56%, #5a1266 62%, #1a0636 62.2%, #0f0427 100%)',
    thumb: 'repeating-linear-gradient(180deg, rgb(255 79 216 / 0.8) 0 1px, transparent 1px 7px) 0 100% / 100% 38% no-repeat, repeating-linear-gradient(90deg, rgb(255 79 216 / 0.6) 0 1px, transparent 1px 10px) 0 100% / 100% 38% no-repeat, linear-gradient(180deg, #0f0427, #7a1880 62%, #1a0636 62%)',
  },
  hiperespaco: {
    scene: 'radial-gradient(60% 45% at 50% 45%, rgb(64 72 190 / 0.32), transparent 75%)',
    thumb: `radial-gradient(circle at 50% 50%, rgb(120 130 255 / 0.55), transparent 55%), ${stars(19, 34, 90, 120, '#cdd4ff')} 0 0 / 90px`,
  },
  brasas: {
    scene: 'radial-gradient(110% 46% at 50% 108%, rgb(214 66 18 / 0.5), transparent 75%), linear-gradient(180deg, #140705, #240c07)',
    thumb: `radial-gradient(110% 60% at 50% 110%, rgb(255 98 32 / 0.85), transparent 75%), ${stars(29, 18, 90, 120, '#ff9d4d')} 0 0 / 90px`,
  },
  'aurora-viva': {
    scene: 'linear-gradient(180deg, #071021, #0b1a30)',
    thumb: 'radial-gradient(80% 40% at 25% 25%, rgb(36 214 160 / 0.75), transparent 75%), radial-gradient(80% 40% at 80% 55%, rgb(124 84 255 / 0.75), transparent 75%), linear-gradient(180deg, #071021, #0b1a30)',
  },
  mare: {
    scene: 'linear-gradient(180deg, #f3fbfe, #d9f1f9)',
    thumb: [
      `${wave('#6fc4de', 'M0 170C200 90 380 90 600 160S1000 250 1200 150V320H0z')} 0 100% / 100% 42% no-repeat`,
      `${wave('#a9deee', 'M0 120C240 210 420 200 640 120S1020 40 1200 130V320H0z')} 0 100% / 100% 66% no-repeat`,
    ].join(', '),
  },
  bolhas: {
    scene: 'linear-gradient(165deg, #fff3fa, #f6e4ff 55%, #e9e6ff)',
    thumb: 'radial-gradient(circle at 26% 70%, rgb(255 255 255 / 0.9) 0 10px, rgb(214 130 220 / 0.75) 10.5px 12px, transparent 12.5px), radial-gradient(circle at 74% 38%, rgb(255 255 255 / 0.9) 0 14px, rgb(160 130 240 / 0.7) 14.5px 16px, transparent 16.5px), radial-gradient(circle at 40% 14%, rgb(255 255 255 / 0.9) 0 5px, rgb(240 120 180 / 0.7) 5.5px 7px, transparent 7.5px), linear-gradient(165deg, #ffe6f4, #e6dcff)',
  },
  conexoes: {
    scene: 'radial-gradient(80% 50% at 80% 0%, rgb(40 92 170 / 0.32), transparent 72%), radial-gradient(70% 45% at 0% 100%, rgb(36 120 160 / 0.24), transparent 72%)',
    thumb: `${svg(90, 120, `<g stroke='#5f8fd0' stroke-opacity='.7' stroke-width='.8'><path d='M12 20L44 34L78 18M44 34L30 70L70 62L78 18M30 70L12 104M30 70L58 98L70 62M12 20L30 70M58 98L84 108'/></g><g fill='#a9ccff'><circle cx='12' cy='20' r='2.4'/><circle cx='44' cy='34' r='3'/><circle cx='78' cy='18' r='2.4'/><circle cx='30' cy='70' r='3'/><circle cx='70' cy='62' r='2.4'/><circle cx='12' cy='104' r='2'/><circle cx='58' cy='98' r='2.6'/></g>`)} 0 0 / 90px`,
  },
}

/** Miniatura do fundo pronto, para os seletores do editor. */
export function backgroundThumb(id: string, base: string): string {
  const art = BACKGROUND_ART[id]
  const layers = art?.thumb ?? [art?.scene, art?.fill].filter(Boolean).join(', ')
  return layers ? `${layers}, ${base}` : base
}
