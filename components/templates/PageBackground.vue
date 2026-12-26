<script setup lang="ts">
import type { Painter } from '~/utils/backgroundPainters'
import { BACKGROUND_ART } from '~/utils/backgroundArt'

/**
 * Camada do fundo pronto, atrás do conteúdo (z-index -1 dentro do .lp-root isolado).
 *
 * Os animados entram depois da página pronta e se comportam: param fora da tela e com a
 * aba escondida, desenham um quadro só para quem prefere menos movimento ou economiza
 * dados, e baixam a qualidade se o aparelho não acompanhar.
 */
const props = defineProps<{ preset: string; animated: boolean; preview?: boolean }>()

const art = computed(() => BACKGROUND_ART[props.preset] ?? {})
const canvas = ref<HTMLCanvasElement | null>(null)
const ready = ref(false)

/** A vitrine do site congela os celulares de trás. Fora dela, nunca está ligado. */
const frozen = inject<Ref<boolean>>('lp-still', ref(false))

let painter: Painter | null = null
let frame = 0
let last = 0
let clock = 0
let visible = true
let still = false
let scale = 1
let slowFrames = 0
let observer: IntersectionObserver | null = null
let resizer: ResizeObserver | null = null
let run = 0

function isLite(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number }
  return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 3
}

function tick(now: number): void {
  frame = 0
  if (!painter || !visible || document.hidden) return
  const elapsed = (now - last) / 1000
  if (elapsed >= 1 / painter.fps - 0.004) {
    last = now
    // Depois de uma pausa o tempo não "pula".
    const dt = Math.min(elapsed, 0.1)
    clock += dt
    const start = performance.now()
    painter.draw(clock, dt)
    slowFrames = performance.now() - start > 9 ? slowFrames + 1 : 0
    if (slowFrames > 20 && scale > 0.5) {
      slowFrames = 0
      scale = 0.5
      void build()
    }
  }
  play()
}

function play(): void {
  if (!frame && painter && !still && !frozen.value && visible && !document.hidden) frame = requestAnimationFrame(tick)
}
function pause(): void {
  cancelAnimationFrame(frame)
  frame = 0
}

async function build(): Promise<void> {
  const token = ++run
  const el = canvas.value
  if (!el || !props.animated) return
  const { BACKGROUND_PAINTERS } = await import('~/utils/backgroundPainters')
  // Trocou de fundo (ou saiu da página) enquanto baixava.
  if (token !== run || !canvas.value) return
  const w = el.clientWidth
  const h = el.clientHeight
  const ctx = el.getContext('2d')
  const factory = BACKGROUND_PAINTERS[props.preset]
  if (!ctx || !factory || !w || !h) return
  const lite = isLite()
  const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5) * scale
  el.width = Math.round(w * dpr)
  el.height = Math.round(h * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  painter = factory(ctx, w, h, lite || scale < 1)
  painter.draw(clock, 0)
  ready.value = true
  play()
}

function onVisibility(): void {
  if (document.hidden) pause()
  else play()
}

function start(): void {
  if (!props.animated || !canvas.value) return
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
  still = matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(nav.connection?.saveData)
  observer = new IntersectionObserver(([entry]) => {
    visible = entry!.isIntersecting
    if (visible) play()
    else pause()
  })
  observer.observe(canvas.value)
  let size = ''
  resizer = new ResizeObserver(([entry]) => {
    // A barra de endereço do celular muda a altura o tempo todo: só refaz quando
    // muda de verdade.
    const { width, height } = entry!.contentRect
    const next = `${Math.round(width)}x${Math.round(height / 120)}`
    if (next === size) return
    size = next
    void build()
  })
  resizer.observe(canvas.value)
  document.addEventListener('visibilitychange', onVisibility)
}

function stop(): void {
  run++
  pause()
  painter = null
  ready.value = false
  observer?.disconnect()
  resizer?.disconnect()
  document.removeEventListener('visibilitychange', onVisibility)
}

watch(frozen, (value) => (value ? pause() : play()))

onMounted(start)
onBeforeUnmount(stop)
watch(() => props.preset, async () => {
  stop()
  clock = 0
  scale = 1
  await nextTick()
  start()
})
</script>

<template>
  <div
    class="lp-bg"
    :class="{ 'lp-bg--preview': preview }"
    :style="{ background: art.fill }"
    :data-background="preset"
    aria-hidden="true"
  >
    <div class="lp-bg__scene" :style="{ background: art.scene }">
      <canvas v-if="animated" ref="canvas" class="lp-bg__canvas" :class="{ 'lp-bg__canvas--on': ready }" />
    </div>
  </div>
</template>

<style scoped>
.lp-bg {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
}
/* Do tamanho da tela e parada enquanto a página rola. */
.lp-bg__scene {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100lvh;
  max-height: 100%;
}
/* Na prévia do editor quem rola é a moldura do celular. */
.lp-bg--preview .lp-bg__scene {
  height: 628px;
}
.lp-bg__canvas {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 0.6s ease;
}
.lp-bg__canvas--on {
  opacity: 1;
}
@media (prefers-reduced-motion: reduce) {
  .lp-bg__canvas { transition: none; }
}
</style>
