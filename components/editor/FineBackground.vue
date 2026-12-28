<script setup lang="ts">
import type { Theme } from '~/types/api'

// Fundo de cor sólida ou degradê, nos ajustes finos (Premium: dá para experimentar, o
// aviso vem ao salvar). Desenhos prontos e imagem ficam em BackgroundPicker.
const theme = defineModel<Theme>({ required: true })
const props = defineProps<{ template: string }>()

const editor = useEditorContext()
const canCustom = computed(() => editor.hasFeature('custom_background'))

const TYPES = [
  { value: undefined, label: 'Do tema' },
  { value: 'color', label: 'Cor sólida' },
  { value: 'gradient', label: 'Degradê' },
] as const
const DIRECTIONS = [
  { value: '180deg', icon: 'i-lucide-arrow-down', label: 'De cima para baixo' },
  { value: '90deg', icon: 'i-lucide-arrow-right', label: 'Da esquerda para a direita' },
  { value: '135deg', icon: 'i-lucide-arrow-down-right', label: 'Diagonal para baixo' },
  { value: '45deg', icon: 'i-lucide-arrow-up-right', label: 'Diagonal para cima' },
] as const
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

const otherName = computed(() => {
  if (theme.value.background_type === 'image') return 'sua imagem'
  return backgroundPreset(theme.value)?.name
})

/** Começa da cor que a página já tem, para a pessoa ajustar a partir dela. */
function startColor(): string {
  const t = theme.value
  return t.background_from
    ?? (t.background_type === 'color' ? t.background_value : undefined)
    ?? backgroundPreset(t)?.base
    ?? templateSwatch(props.template).bg.match(/#[0-9a-f]{6}/i)?.[0]
    ?? '#ffffff'
}

function choose(type: (typeof TYPES)[number]['value']): void {
  if (theme.value.background_type === type) return
  if (editor.deny(Boolean(type) && !canCustom.value)) return
  const from = startColor()
  const next = applyBackground(theme.value, null)
  if (type === 'color') Object.assign(next, { background_type: type, background_value: from })
  if (type === 'gradient') {
    const accent = next.button_color
    Object.assign(next, {
      background_type: type,
      background_from: from,
      background_to: accent && accent.toLowerCase() !== from.toLowerCase() ? accent : '#8b5cf6',
      background_direction: '180deg',
    })
  }
  theme.value = next
}

// ---- Leitura ----

const colors = computed(() => {
  const t = theme.value
  const used = t.background_type === 'color'
    ? [t.background_value]
    : t.background_type === 'gradient' ? [t.background_from, t.background_to] : []
  return used.every((c) => c && HEX.test(c)) ? (used as string[]) : []
})
const worst = (ink: string) => Math.min(...colors.value.map((c) => contrastRatio(ink, c)))
const bestInk = computed(() => (worst('#ffffff') > worst('#111827') ? '#ffffff' : '#111827'))
const hardToRead = computed(() => {
  if (!colors.value.length) return false
  const ink = theme.value.text_color ?? (LIGHT_TEMPLATES.has(props.template) ? '#111827' : '#ffffff')
  // Num degradê de claro para escuro nenhuma cor é perfeita: só avisa se der para melhorar.
  return HEX.test(ink) && worst(ink) < 4.5 && worst(bestInk.value) > worst(ink) + 0.5
})

function fixText(): void {
  const ink = bestInk.value
  const next: Theme = { ...theme.value, text_color: ink }
  // Botão translúcido deixa o fundo passar: ganha cor própria para continuar legível.
  if (!next.button_color && TRANSLUCENT_TEMPLATES.has(props.template)) {
    next.button_color = ink
    next.button_text_color = readableOn(ink)
  }
  theme.value = next
}
</script>

<template>
  <div data-testid="fine-background">
    <p class="mb-2 flex items-center gap-2 text-sm font-medium">
      Cor do fundo
      <UBadge v-if="!canCustom" color="primary" variant="subtle" size="sm">Premium</UBadge>
    </p>
    <div class="flex flex-wrap gap-2">
      <UButton
        v-for="t in TYPES"
        :key="t.label"
        size="sm"
        :variant="theme.background_type === t.value ? 'solid' : 'subtle'"
        :color="theme.background_type === t.value ? 'primary' : 'neutral'"
        :aria-pressed="theme.background_type === t.value"
        @click="choose(t.value)"
      >
        {{ t.label }}
      </UButton>
    </div>
    <p v-if="otherName" class="mt-2 text-xs text-gray-600 dark:text-gray-300">
      Em uso: {{ otherName }}. Escolher uma cor troca esse fundo.
    </p>

    <ColorField v-if="theme.background_type === 'color'" v-model="theme.background_value" label="Cor" class="mt-3" />

    <div v-else-if="theme.background_type === 'gradient'" class="mt-3 space-y-3">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ColorField v-model="theme.background_from" label="Começa em" />
        <ColorField v-model="theme.background_to" label="Termina em" />
      </div>
      <div>
        <p class="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Direção</p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="d in DIRECTIONS"
            :key="d.value"
            size="sm"
            :icon="d.icon"
            :aria-label="d.label"
            :aria-pressed="(theme.background_direction || '135deg') === d.value"
            :variant="(theme.background_direction || '135deg') === d.value ? 'solid' : 'subtle'"
            :color="(theme.background_direction || '135deg') === d.value ? 'primary' : 'neutral'"
            @click="theme.background_direction = d.value"
          />
        </div>
      </div>
    </div>

    <div
      v-if="hardToRead"
      class="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
      role="status"
    >
      <span class="min-w-40 flex-1">O texto ficou difícil de ler neste fundo.</span>
      <UButton size="sm" color="neutral" variant="solid" @click="fixText">Ajustar o texto</UButton>
    </div>
  </div>
</template>
