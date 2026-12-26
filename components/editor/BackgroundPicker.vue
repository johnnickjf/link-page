<script setup lang="ts">
import type { Theme } from '~/types/api'
import { backgroundThumb } from '~/utils/backgroundArt'
import type { LookFilter, LookItem } from '~/utils/looks'

// Fundos prontos (estáticos em todos os planos, animados nos pagos) e, no Premium, cor,
// gradiente ou imagem próprios.
const theme = defineModel<Theme>({ required: true })
const filter = defineModel<LookFilter>('filter', { required: true })
const props = defineProps<{ template: string }>()

const auth = useAuthStore()
const { uploadImage } = useImageUpload()
const { open: openPremiumUpsell } = usePremiumUpsell()
const canCustom = computed(() => auth.canUseFeature('custom_background'))

const shown = computed(() => BACKGROUND_PRESETS.filter((b) => matchesLook(b, filter.value)))
const still = computed(() => shown.value.filter((b) => !b.animated))
const animated = computed(() => shown.value.filter((b) => b.animated))

const CUSTOM: LookItem = { plan: 'premium' }
const isCustom = computed(() => CUSTOM_TYPES.some((t) => t.value === theme.value.background_type))
const showCustom = computed(() => isCustom.value || matchesLook(CUSTOM, filter.value))
const current = computed<{ name: string, look?: LookItem }>(() => {
  const preset = backgroundPreset(theme.value)
  if (preset) return { name: preset.name, look: preset }
  return { name: isCustom.value ? 'fundo que você criou' : 'fundo do tema' }
})
const original = computed(() => templateSwatch(props.template))

const CUSTOM_TYPES = [
  { value: 'color', label: 'Cor' },
  { value: 'gradient', label: 'Gradiente' },
  { value: 'image', label: 'Imagem' },
] as const

const directions = [
  { value: '135deg', label: '↘', aria: 'Diagonal (baixo-direita)' },
  { value: '90deg', label: '→', aria: 'Horizontal (direita)' },
  { value: '180deg', label: '↓', aria: 'Vertical (baixo)' },
  { value: '45deg', label: '↗', aria: 'Diagonal (cima-direita)' },
]

function isLocked(b: BackgroundPreset): boolean {
  return b.plan !== 'free' && !auth.hasFeature(`background:${b.id}`)
}
function choose(b: BackgroundPreset): void {
  if (isLocked(b)) {
    openPremiumUpsell(b.plan === 'gamer' ? 'gamer' : 'premium')
    return
  }
  theme.value = applyBackground(theme.value, b)
}
function chooseCustom(type: (typeof CUSTOM_TYPES)[number]['value']): void {
  if (!canCustom.value) {
    openPremiumUpsell()
    return
  }
  if (theme.value.background_type === type) return
  theme.value = { ...applyBackground(theme.value, null), background_type: type }
}
const isActive = (b: BackgroundPreset) =>
  theme.value.background_type === 'preset' && theme.value.background_preset === b.id
</script>

<template>
  <div data-look-section>
    <h3 id="bg-title" class="text-sm font-medium">Fundo</h3>
    <LookCurrent v-model:filter="filter" class="mb-3" :name="current.name" :look="current.look" />

    <div role="radiogroup" aria-labelledby="bg-title" class="space-y-4" data-testid="backgrounds">
      <div class="grid grid-cols-4 gap-x-2 gap-y-3">
        <button type="button" role="radio" :aria-checked="!theme.background_type" class="look-option group" @click="theme = applyBackground(theme, null)">
          <span class="look-tile" :class="{ 'look-tile--on': !theme.background_type }" :style="{ background: original.bg }" />
          <span class="look-label">Do tema</span>
        </button>
        <button
          v-for="b in still"
          :key="b.id"
          type="button"
          role="radio"
          :aria-checked="isActive(b)"
          class="look-option group"
          :data-background-option="b.id"
          @click="choose(b)"
        >
          <span class="look-tile" :class="{ 'look-tile--on': isActive(b) }" :style="{ background: backgroundThumb(b.id, b.base) }" />
          <span class="look-label">{{ b.name }}</span>
        </button>
      </div>

      <div v-if="animated.length">
        <p class="mb-2 text-xs font-medium text-gray-600 dark:text-gray-300">Animados</p>
        <div class="grid grid-cols-4 gap-x-2 gap-y-3">
          <button
            v-for="b in animated"
            :key="b.id"
            type="button"
            role="radio"
            :aria-checked="isActive(b)"
            class="look-option group"
            :data-background-option="b.id"
            @click="choose(b)"
          >
            <span class="look-tile" :class="{ 'look-tile--on': isActive(b) }" :style="{ background: backgroundThumb(b.id, b.base) }">
              <span class="absolute bottom-1 right-1 flex size-5 items-center justify-center rounded-full bg-white text-gray-900 shadow">
                <UIcon name="i-lucide-play" class="size-2.5" aria-hidden="true" />
              </span>
            </span>
            <span class="look-label">{{ b.name }}</span>
            <LookPlanTag v-if="isLocked(b)" :plan="b.plan" />
          </button>
        </div>
      </div>
    </div>

    <div v-if="showCustom" class="mt-4">
      <p class="mb-2 flex items-center gap-2 text-xs font-medium text-gray-600 dark:text-gray-300">
        Faça o seu
        <UBadge v-if="!canCustom" color="primary" variant="subtle" size="sm">Premium</UBadge>
      </p>
      <div class="flex flex-wrap gap-2">
        <UButton
          v-for="t in CUSTOM_TYPES"
          :key="t.value"
          size="sm"
          :icon="canCustom ? undefined : 'i-lucide-lock'"
          :variant="theme.background_type === t.value ? 'solid' : 'subtle'"
          :color="theme.background_type === t.value ? 'primary' : 'neutral'"
          @click="chooseCustom(t.value)"
        >
          {{ t.label }}
        </UButton>
      </div>

      <div v-if="canCustom" class="mt-3">
        <ColorField v-if="theme.background_type === 'color'" v-model="theme.background_value" label="Cor de fundo" />

        <div v-else-if="theme.background_type === 'gradient'" class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <ColorField v-model="theme.background_from" label="De" />
            <ColorField v-model="theme.background_to" label="Para" />
          </div>
          <div class="flex flex-wrap gap-2">
            <UButton
              v-for="d in directions"
              :key="d.value"
              size="sm"
              :aria-label="d.aria"
              :variant="theme.background_direction === d.value ? 'solid' : 'subtle'"
              :color="theme.background_direction === d.value ? 'primary' : 'neutral'"
              @click="theme.background_direction = d.value"
            >
              {{ d.label }}
            </UButton>
          </div>
        </div>

        <ImageUploadField
          v-else-if="theme.background_type === 'image'"
          v-model="theme.background_value"
          :uploader="uploadImage"
          rounded="lg"
          label="Imagem de fundo"
        />
      </div>
    </div>
    <LookNext v-model="filter" />
  </div>
</template>
