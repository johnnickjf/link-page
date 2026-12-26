<script setup lang="ts">
import type { Theme } from '~/types/api'
import { backgroundThumb } from '~/utils/backgroundArt'

// Combinações prontas: um toque troca fundo e botões juntos.
const theme = defineModel<Theme>({ required: true })
const props = defineProps<{ template: string }>()

const active = computed(() => activeKit(theme.value))
const original = computed(() => templateSwatch(props.template))

function thumb(kit: Kit): string {
  const preset = BACKGROUND_PRESETS.find((b) => b.id === kit.background)
  return backgroundThumb(kit.background, preset?.base ?? '#fff')
}
const RADIUS = { pill: '9999px', rounded: '5px', square: '2px' }
</script>

<template>
  <div>
    <h3 id="kits-title" class="text-sm font-medium">Combinações prontas</h3>
    <p class="mb-3 text-xs text-gray-500 dark:text-gray-400">Um toque muda o fundo e os botões. Funciona em qualquer tema.</p>
    <div role="radiogroup" aria-labelledby="kits-title" class="grid grid-cols-4 gap-x-2 gap-y-3" data-testid="kits">
      <button type="button" role="radio" :aria-checked="active === ''" class="look-option group" @click="theme = applyKit(theme, null)">
        <span class="look-circle" :class="{ 'look-circle--on': active === '' }">
          <span class="flex size-full flex-col items-center justify-center gap-1 rounded-full" :style="{ background: original.bg, boxShadow: original.ring ? `inset 0 0 0 1px ${original.ring}` : undefined }">
            <span v-for="i in 2" :key="i" class="h-2 w-8 rounded-sm" :style="{ background: original.bar }" />
          </span>
        </span>
        <span class="look-label">Original</span>
      </button>
      <button
        v-for="kit in KITS"
        :key="kit.id"
        type="button"
        role="radio"
        :aria-checked="active === kit.id"
        class="look-option group"
        :data-kit="kit.id"
        @click="theme = applyKit(theme, kit)"
      >
        <span class="look-circle" :class="{ 'look-circle--on': active === kit.id }">
          <span class="flex size-full flex-col items-center justify-center gap-1 rounded-full" :style="{ background: thumb(kit) }">
            <span v-for="i in 2" :key="i" class="h-2.5 w-9 shadow-sm" :style="{ background: kit.button, borderRadius: RADIUS[kit.style] }" />
          </span>
        </span>
        <span class="look-label">{{ kit.name }}</span>
      </button>
    </div>
  </div>
</template>
