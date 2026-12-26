/**
 * Fundos animados, em canvas 2D. Cada pintor recebe o tamanho da tela e devolve a
 * função que desenha um quadro. Quem controla ritmo, pausa e qualidade é
 * PageBackground.vue; aqui só há desenho.
 *
 * As cores são contidas de propósito: o texto da página fica por cima.
 */
export interface Painter {
  /** Quadros por segundo que o efeito pede (nenhum precisa de 60). */
  fps: number
  /** `t` = segundos desde o início; `dt` = segundos desde o quadro anterior. */
  draw: (t: number, dt: number) => void
}
type PainterFactory = (ctx: CanvasRenderingContext2D, w: number, h: number, lite: boolean) => Painter

const TAU = Math.PI * 2
const rnd = (min: number, max: number) => min + Math.random() * (max - min)

const codeRain: PainterFactory = (ctx, w, h, lite) => {
  const size = 16
  const glyphs = '0123456789ABCDEFHKLNXYZ<>=+*#{}[]/$'
  const cols = Math.ceil(w / (lite ? size * 1.7 : size * 1.25))
  const gap = w / cols
  const rows = Math.ceil(h / size)
  const drops = Array.from({ length: cols }, () => ({
    y: rnd(-rows * 0.2, rows * 1.4),
    speed: rnd(5, 12),
    length: Math.floor(rnd(8, 20)),
    chars: Array.from({ length: 24 }, () => glyphs[Math.floor(Math.random() * glyphs.length)]!),
  }))
  return {
    fps: 16,
    draw(_t, dt) {
      ctx.clearRect(0, 0, w, h)
      ctx.font = `600 ${size - 1}px ui-monospace, Menlo, Consolas, monospace`
      ctx.textAlign = 'center'
      drops.forEach((d, i) => {
        d.y += d.speed * dt
        if (d.y - d.length > rows) {
          d.y = rnd(-12, 0)
          d.speed = rnd(5, 12)
        }
        const head = Math.floor(d.y)
        for (let k = 0; k < d.length; k++) {
          const row = head - k
          if (row < 0 || row > rows) continue
          ctx.fillStyle = k === 0 ? 'rgb(120 235 165 / 0.75)' : `rgb(34 160 84 / ${0.62 * (1 - k / d.length)})`
          ctx.fillText(d.chars[(row + i * 7) % d.chars.length]!, (i + 0.5) * gap, (row + 1) * size)
        }
        if (Math.random() < 0.25) d.chars[Math.floor(Math.random() * d.chars.length)] = glyphs[Math.floor(Math.random() * glyphs.length)]!
      })
    },
  }
}

const neonGrid: PainterFactory = (ctx, w, h) => {
  const horizon = h * 0.62
  const depth = h - horizon
  const lanes = Math.max(9, Math.ceil(w / 90))
  return {
    fps: 30,
    draw(t) {
      ctx.clearRect(0, 0, w, h)
      ctx.lineWidth = 1.2
      ctx.strokeStyle = 'rgb(255 79 216 / 0.42)'
      ctx.beginPath()
      for (let i = -lanes; i <= lanes; i++) {
        ctx.moveTo(w / 2 + i * 14, horizon)
        ctx.lineTo(w / 2 + i * (w / lanes) * 1.9, h)
      }
      ctx.stroke()
      // Linhas que vêm do horizonte: a distância cresce ao quadrado.
      const rows = 12
      for (let i = 0; i < rows; i++) {
        const p = (i + ((t * 0.55) % 1)) / rows
        ctx.strokeStyle = `rgb(255 79 216 / ${0.08 + p * 0.42})`
        ctx.beginPath()
        const y = horizon + depth * p * p
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
      ctx.fillStyle = `rgb(94 234 255 / ${0.5 + Math.sin(t * 1.6) * 0.12})`
      ctx.fillRect(0, horizon - 1, w, 2)
    },
  }
}

const hyperspace: PainterFactory = (ctx, w, h, lite) => {
  const cx = w / 2
  const cy = h * 0.45
  const reach = Math.hypot(w, h) / 2
  const star = (spread: boolean) => ({
    angle: rnd(0, TAU),
    r: spread ? rnd(40, reach) : rnd(24, 70),
    speed: rnd(0.35, 1),
    tint: Math.random() < 0.3 ? '160 176 255' : '255 255 255',
  })
  const all = Array.from({ length: lite ? 60 : Math.min(220, Math.round((w * h) / 2600)) }, () => star(true))
  return {
    fps: 30,
    draw(_t, dt) {
      ctx.clearRect(0, 0, w, h)
      ctx.lineCap = 'round'
      all.forEach((s, i) => {
        s.r += s.r * s.speed * dt * 0.75
        if (s.r > reach) all[i] = star(false)
        const p = s.r / reach
        const cos = Math.cos(s.angle)
        const sin = Math.sin(s.angle)
        const tail = s.r - 3 - p * 34 * s.speed
        ctx.strokeStyle = `rgb(${s.tint} / ${Math.min(0.62, p * 1.1)})`
        ctx.lineWidth = 0.7 + p * 1.5
        ctx.beginPath()
        ctx.moveTo(cx + cos * tail, cy + sin * tail)
        ctx.lineTo(cx + cos * s.r, cy + sin * s.r)
        ctx.stroke()
      })
    },
  }
}

const embers: PainterFactory = (ctx, w, h, lite) => {
  const ember = (fresh: boolean) => ({
    x: rnd(0, w),
    y: fresh ? h + rnd(0, 40) : rnd(0, h),
    r: rnd(0.8, 2.7),
    rise: rnd(18, 62),
    sway: rnd(0, TAU),
    hue: rnd(14, 38),
  })
  const all = Array.from({ length: lite ? 36 : Math.min(110, Math.round((w * h) / 6500)) }, () => ember(false))
  return {
    fps: 30,
    draw(t, dt) {
      ctx.clearRect(0, 0, w, h)
      all.forEach((e, i) => {
        e.y -= e.rise * dt
        e.x += Math.sin(t * 1.3 + e.sway) * 14 * dt
        if (e.y < -8) all[i] = ember(true)
        const life = Math.max(0, Math.min(1, e.y / h))
        const glow = (0.55 + 0.45 * Math.sin(t * 4 + e.sway)) * (0.18 + life * 0.72)
        ctx.fillStyle = `hsl(${e.hue} 100% 58% / ${glow * 0.2})`
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r * 4, 0, TAU)
        ctx.fill()
        ctx.fillStyle = `hsl(${e.hue} 100% 62% / ${glow})`
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r, 0, TAU)
        ctx.fill()
      })
    },
  }
}

const aurora: PainterFactory = (ctx, w, h) => {
  const veils = [
    { color: '34 190 148', x: 0.22, y: 0.2, r: 0.62, speed: 0.16, phase: 0 },
    { color: '92 70 220', x: 0.82, y: 0.38, r: 0.66, speed: 0.12, phase: 2 },
    { color: '30 128 200', x: 0.4, y: 0.72, r: 0.6, speed: 0.14, phase: 4 },
    { color: '176 58 170', x: 0.9, y: 0.92, r: 0.5, speed: 0.1, phase: 1 },
  ]
  const span = Math.max(w, h * 0.72)
  return {
    fps: 24,
    draw(t) {
      ctx.clearRect(0, 0, w, h)
      for (const v of veils) {
        const x = (v.x + Math.sin(t * v.speed + v.phase) * 0.22) * w
        const y = (v.y + Math.cos(t * v.speed * 1.3 + v.phase) * 0.1) * h
        const r = v.r * span * (1 + Math.sin(t * v.speed * 1.7 + v.phase) * 0.14)
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, `rgb(${v.color} / 0.5)`)
        g.addColorStop(0.45, `rgb(${v.color} / 0.22)`)
        g.addColorStop(1, `rgb(${v.color} / 0)`)
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }
    },
  }
}

const tide: PainterFactory = (ctx, w, h) => {
  const waves = [
    { y: 0.52, amp: 20, len: 460, speed: 0.32, color: 'rgb(176 224 240 / 0.6)' },
    { y: 0.64, amp: 24, len: 380, speed: -0.42, color: 'rgb(140 208 230 / 0.55)' },
    { y: 0.77, amp: 18, len: 520, speed: 0.55, color: 'rgb(110 194 222 / 0.5)' },
    { y: 0.89, amp: 14, len: 340, speed: -0.7, color: 'rgb(92 184 216 / 0.45)' },
  ]
  return {
    fps: 30,
    draw(t) {
      ctx.clearRect(0, 0, w, h)
      for (const wave of waves) {
        ctx.fillStyle = wave.color
        ctx.beginPath()
        ctx.moveTo(0, h)
        for (let x = 0; x <= w + 12; x += 12) {
          const a = (x / wave.len) * TAU + t * wave.speed
          ctx.lineTo(x, h * wave.y + Math.sin(a) * wave.amp + Math.sin(a * 0.5 + t * 0.4) * wave.amp * 0.6)
        }
        ctx.lineTo(w, h)
        ctx.closePath()
        ctx.fill()
      }
    },
  }
}

const bubbles: PainterFactory = (ctx, w, h, lite) => {
  const tints = ['214 120 200', '150 126 236', '240 128 176']
  const bubble = (fresh: boolean) => {
    const r = rnd(6, 34)
    return { r, x: rnd(0, w), y: fresh ? h + r + rnd(0, 60) : rnd(0, h), rise: rnd(10, 26) + (34 - r) * 0.4, sway: rnd(0, TAU), tint: tints[Math.floor(Math.random() * 3)]! }
  }
  const all = Array.from({ length: lite ? 12 : Math.min(34, Math.max(16, Math.round((w * h) / 21000))) }, () => bubble(false))
  return {
    fps: 30,
    draw(t, dt) {
      ctx.clearRect(0, 0, w, h)
      all.forEach((b, i) => {
        b.y -= b.rise * dt
        if (b.y < -b.r) all[i] = bubble(true)
        const x = b.x + Math.sin(t * 0.7 + b.sway) * 10
        ctx.fillStyle = 'rgb(255 255 255 / 0.4)'
        ctx.beginPath()
        ctx.arc(x, b.y, b.r, 0, TAU)
        ctx.fill()
        ctx.strokeStyle = `rgb(${b.tint} / 0.38)`
        ctx.lineWidth = 1.4
        ctx.stroke()
        // Reflexo: é o que faz a bolha parecer bolha.
        ctx.strokeStyle = 'rgb(255 255 255 / 0.95)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(x, b.y, b.r * 0.7, Math.PI * 1.08, Math.PI * 1.42)
        ctx.stroke()
      })
    },
  }
}

const network: PainterFactory = (ctx, w, h, lite) => {
  const link = 118
  const all = Array.from({ length: lite ? 22 : Math.min(64, Math.max(26, Math.round((w * h) / 15000))) }, () => ({
    x: rnd(0, w), y: rnd(0, h), vx: rnd(-11, 11), vy: rnd(-11, 11), r: rnd(1.3, 2.6),
  }))
  return {
    fps: 30,
    draw(_t, dt) {
      ctx.clearRect(0, 0, w, h)
      for (const p of all) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.x < 0 || p.x > w) p.vx = Math.abs(p.vx) * (p.x < 0 ? 1 : -1)
        if (p.y < 0 || p.y > h) p.vy = Math.abs(p.vy) * (p.y < 0 ? 1 : -1)
      }
      ctx.lineWidth = 1
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) {
          const a = all[i]!
          const b = all[j]!
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d > link) continue
          ctx.strokeStyle = `rgb(96 146 214 / ${(1 - d / link) * 0.42})`
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }
      ctx.fillStyle = 'rgb(140 184 240 / 0.7)'
      for (const p of all) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, TAU)
        ctx.fill()
      }
    },
  }
}

export const BACKGROUND_PAINTERS: Record<string, PainterFactory> = {
  'chuva-codigo': codeRain,
  'grade-neon': neonGrid,
  hiperespaco: hyperspace,
  brasas: embers,
  'aurora-viva': aurora,
  mare: tide,
  bolhas: bubbles,
  conexoes: network,
}
