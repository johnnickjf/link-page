<script setup lang="ts">
import type { Theme } from '~/types/api'
import { backgroundThumb } from '~/utils/backgroundArt'
import type { LookFilter, LookItem } from '~/utils/looks'

// Fundos prontos (estáticos em todos os planos, animados nos pagos) e, no Premium, imagem
// própria. Cor sólida e degradê ficam nos ajustes finos (FineBackground).
const theme = defineModel<Theme>({ required: true })
const filter = defineModel<LookFilter>('filter', { required: true })
const props = defineProps<{ template: string }>()
/** `colors`: levar aos ajustes finos, onde ficam cor sólida e degradê. */
const emit = defineEmits<{ colors: [] }>()

const editor = useEditorContext()
const { uploadImage } = useImageUpload()
const canCustom = computed(() => editor.hasFeature('custom_background'))

const shown = computed(() => BACKGROUND_PRESETS.filter((b) => matchesLook(b, filter.value)))
const still = computed(() => shown.value.filter((b) => !b.animated))
const animated = computed(() => shown.value.filter((b) => b.animated))

const CUSTOM: LookItem = { plan: 'premium' }
const isImage = computed(() => theme.value.background_type === 'image')
const showImage = computed(() => isImage.value || matchesLook(CUSTOM, filter.value))
const OWN_NAMES: Record<string, string> = { color: 'cor sólida', gradient: 'degradê', image: 'sua imagem' }
const current = computed<{ name: string, look?: LookItem }>(() => {
  const preset = backgroundPreset(theme.value)
  if (preset) return { name: preset.name, look: preset }
  return { name: OWN_NAMES[theme.value.background_type ?? ''] ?? 'fundo do tema' }
})
const original = computed(() => templateSwatch(props.template))

function isLocked(b: BackgroundPreset): boolean {
  return b.plan !== 'free' && !editor.hasFeature(`background:${b.id}`)
}
function choose(b: BackgroundPreset): void {
  if (editor.deny(isLocked(b))) return
  theme.value = applyBackground(theme.value, b)
}
function chooseImage(): void {
  if (editor.deny(!canCustom.value)) return
  if (!isImage.value) theme.value = { ...applyBackground(theme.value, null), background_type: 'image' }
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
            :aria-disabled="editor.assisted && isLocked(b) ? true : undefined"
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

    <div class="mt-4 flex flex-wrap items-center gap-2">
      <UButton
        v-if="showImage"
        size="sm"
        icon="i-lucide-image"
        :variant="isImage ? 'solid' : 'subtle'"
        :color="isImage ? 'primary' : 'neutral'"
        :aria-pressed="isImage"
        @click="chooseImage"
      >
        Sua imagem
        <UBadge v-if="!canCustom" color="primary" variant="subtle" size="sm">Premium</UBadge>
      </UButton>
      <UButton size="sm" icon="i-lucide-paint-bucket" variant="subtle" color="neutral" data-testid="background-colors" @click="emit('colors')">
        Cor ou degradê
      </UButton>
    </div>
    <ImageUploadField
      v-if="isImage"
      v-model="theme.background_value"
      class="mt-3"
      :uploader="uploadImage"
      rounded="lg"
      label="Imagem de fundo"
    />
    <LookNext v-model="filter" />
  </div>
</template>
