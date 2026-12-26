<script setup lang="ts">
import type { Theme } from '~/types/api'

const theme = defineModel<Theme>({ required: true })
defineProps<{ avatarUrl?: string }>()

const SHAPES = [
  { value: undefined, label: 'Do tema' },
  { value: 'circle', label: 'Redonda' },
  { value: 'square', label: 'Quadrada' },
  { value: 'cover', label: 'Capa' },
] as const

function choose(value: Theme['avatar_shape']): void {
  const { avatar_shape: _old, ...rest } = theme.value
  theme.value = value ? { ...rest, avatar_shape: value } : rest
}
</script>

<template>
  <div>
    <h3 id="shape-title" class="text-sm font-medium">Formato da foto</h3>
    <p class="mb-3 text-xs text-gray-500 dark:text-gray-400">Na capa, a foto ocupa o topo da página e só o finalzinho se mistura com o fundo.</p>
    <div role="radiogroup" aria-labelledby="shape-title" class="grid grid-cols-4 gap-2" data-testid="photo-shapes">
      <button
        v-for="s in SHAPES"
        :key="s.label"
        type="button"
        role="radio"
        :aria-checked="theme.avatar_shape === s.value"
        class="look-option group"
        :data-shape="s.value ?? 'default'"
        @click="choose(s.value)"
      >
        <span class="look-tile" :class="{ 'look-tile--on': theme.avatar_shape === s.value }">
          <span v-if="s.value === 'cover'" class="absolute inset-x-0 top-0 h-3/5 bg-gradient-to-b from-primary-400 from-70% to-transparent">
            <img v-if="avatarUrl" :src="avatarUrl" alt="" class="size-full object-cover [mask-image:linear-gradient(#000_75%,transparent)]">
          </span>
          <UIcon v-else-if="!s.value" name="i-lucide-sparkles" class="absolute left-1/2 top-2.5 size-6 -translate-x-1/2 text-primary-600" />
          <span v-else class="absolute left-1/2 top-2.5 size-6 -translate-x-1/2 overflow-hidden bg-primary-400" :class="s.value === 'circle' ? 'rounded-full' : 'rounded-md'">
            <img v-if="avatarUrl" :src="avatarUrl" alt="" class="size-full object-cover">
          </span>
          <span class="absolute inset-x-3 bottom-4 h-1.5 rounded-full bg-gray-300 dark:bg-gray-600" />
          <span class="absolute inset-x-3 bottom-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-gray-600" />
        </span>
        <span class="look-label">{{ s.label }}</span>
      </button>
    </div>
  </div>
</template>
