<script setup lang="ts">
import type { PublicTab } from '~/types/api'

// Toggle de seções na página pública. Fica logo abaixo do cabeçalho (via slot
// do template) e herda o tema pelas variáveis --lp-* já definidas no root de
// cada template. A barra é só um tom do texto sobre o fundo da página; a aba
// ativa é cheia, na cor de destaque (a do botão, quando a pessoa escolhe uma). As
// cores --lp-link-* não servem: em vários temas são translúcidas e a ativa sumiria.
defineProps<{ tabs: PublicTab[] }>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <div class="mt-6 flex justify-center">
    <div class="lp-tabs" role="tablist">
      <button
        v-for="t in tabs"
        :key="t.id"
        type="button"
        role="tab"
        :aria-selected="t.id === model"
        class="lp-tab"
        :class="{ 'lp-tab--active': t.id === model }"
        @click="model = t.id"
      >
        <UIcon v-if="t.icon" :name="t.icon" class="size-4 shrink-0" />
        <span class="truncate">{{ t.name }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.lp-tabs {
  display: inline-flex;
  max-width: 100%;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.25rem;
  padding: 0.25rem;
  border-radius: 9999px;
  border: 1px solid color-mix(in srgb, var(--lp-text, #111827) 14%, transparent);
  background: color-mix(in srgb, var(--lp-text, #111827) 8%, transparent);
}
.lp-tab {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 36px;
  max-width: 11rem;
  padding: 0.35rem 0.95rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--lp-text, #111827);
  transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}
.lp-tab--active {
  background: var(--lp-accent, #4f46e5);
  color: var(--lp-accent-fg, #fff);
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.12);
}
@media (hover: hover) {
  .lp-tab:not(.lp-tab--active):hover {
    background: color-mix(in srgb, var(--lp-text, #111827) 10%, transparent);
  }
}
</style>
