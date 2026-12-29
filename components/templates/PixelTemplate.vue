<script setup lang="ts">
import type { PublicBlock, Theme } from '~/types/api'

const props = defineProps<{
  title: string
  bio?: string | null
  avatarUrl?: string | null
  theme?: Theme | null
  blocks: PublicBlock[]
  preview?: boolean
}>()

</script>

<template>
  <TemplateShell
    v-bind="props"
    root-class="pixel-root px-5 py-14"
    content-class="pixel-content mx-auto flex w-full max-w-[480px] flex-col items-center"
    blocks-class="mt-7 w-full space-y-3"
    default-accent="#22c55e"
  >
    <template #header="{ initials }">

      <!-- Avatar quadrado -->
      <div class="pixel-avatar lp-avatar lp-avatar-frame">
        <img
          v-if="avatarUrl"
          :src="avatarUrl"
          :alt="title"
          class="pixel-avatar__img"
          fetchpriority="high"
        />
        <div v-else class="pixel-avatar__initials">{{ initials }}</div>
      </div>

      <!-- Título em fonte pixel -->
      <h1
        class="pixel-title mt-6 text-center"
        :style="{ color: 'var(--lp-text)' }"
      >
        {{ title }}
      </h1>

      <!-- Bio -->
      <p
        v-if="bio"
        class="pixel-bio mt-3 max-w-xs text-center"
        :style="{ color: 'var(--lp-muted)' }"
      >
        {{ bio }}
      </p>
    </template>

    <template #tabs><slot name="tabs" /></template>
  </TemplateShell>
</template>

<style scoped>
/* ── Base ── */
.pixel-root {
  --lp-square-radius: 0px;
  position: relative;
  overflow: hidden;
  background-color: #0a0a16;

  --lp-text:        #f0f0f0;
  --lp-muted:       #a3a3cc;
  --lp-link-bg:     #0f0f28;
  --lp-link-fg:     var(--lp-accent);
  --lp-link-border: var(--lp-accent);
  --lp-link-radius: 0;
  --lp-link-shadow: 4px 4px 0 #000;
}

/* Grade sempre visível, independente da cor/fundo personalizado. */
.pixel-root::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
  background-size: 16px 16px;
}

/* Conteúdo acima da grade. */
.pixel-root :deep(.pixel-content) {
  position: relative;
  z-index: 1;
}

/* ── Título ── */
.pixel-title {
  font-family: 'Press Start 2P', monospace;
  /* Antes chegava a 0.6rem no celular: ilegível. */
  font-size: clamp(0.85rem, 4vw, 1.05rem);
  line-height: 1.9;
  letter-spacing: 0.04em;
  overflow-wrap: anywhere;
  text-shadow: 2px 2px 0 rgba(0, 0, 0, 0.7);
}

/* Cursor retrô piscante — identidade de terminal/game clássico. Anima só
   visibility num glifo minúsculo (custo de paint desprezível). */
.pixel-title::after {
  content: '▌';
  margin-left: 0.3em;
  color: var(--lp-accent);
  animation: pixel-blink 1.1s steps(2, start) infinite;
}
@keyframes pixel-blink {
  to { visibility: hidden; }
}
@media (prefers-reduced-motion: reduce) {
  .pixel-title::after { animation: none; }
}

/* ── Bio ── */
.pixel-bio {
  font-family: 'VT323', ui-monospace, monospace;
  font-size: 1.2rem;
  line-height: 1.25;
}

/* ── Avatar quadrado ── */
.pixel-avatar {
  width: 88px;
  height: 88px;
  border: 3px solid var(--lp-accent);
  box-shadow: 4px 4px 0 #000;
  flex-shrink: 0;
}
.pixel-avatar__img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  image-rendering: pixelated;
}
.pixel-avatar__initials {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Press Start 2P', monospace;
  font-size: 1.5rem;
  color: var(--lp-accent);
  background: #0f0f28;
}

/* ── Botões: pixel shadow + sem translateY ── */
.pixel-root :deep(.lp-link) {
  border-width: 2px;
  font-size: 0.72rem;
  line-height: 1.6;
  --lp-text-shift: 0; /* a fonte daqui é fixa: o ajuste da fonte escolhida não vale */
  font-family: 'Press Start 2P', monospace;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  min-height: 44px; /* área de toque mínima recomendada (iOS HIG) */
  white-space: normal;
  word-break: break-word;
  box-shadow: 4px 4px 0 #000;
  transition: box-shadow 0.06s steps(1), transform 0.06s steps(1);
}
@media (hover: hover) {
  .pixel-root :deep(.lp-link:hover) {
    transform: none;
    box-shadow: 6px 6px 0 #000;
  }
  /* ── Social: sem scale, apenas cor ── */
  .pixel-root :deep(.lp-social:hover) {
    transform: none;
    color: var(--lp-text);
  }
}
/* "Pressionar" pixelado funciona também no toque (fora do media query). */
.pixel-root :deep(.lp-link:active) {
  transform: translate(4px, 4px);
  box-shadow: none;
}
</style>
