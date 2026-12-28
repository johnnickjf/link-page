<script setup lang="ts">
import type { Theme } from '~/types/api'
import type { LookFilter } from '~/utils/looks'

// v-model = objeto theme (alimenta o preview ao vivo); "Salvar" persiste via PUT.
const theme = defineModel<Theme>({ required: true })
const filter = defineModel<LookFilter>('filter', { required: true })
defineProps<{ saving?: boolean; template: string; avatarUrl?: string; canUndo?: boolean }>()
/** `step`: um toque vai mudar o visual agora (para o Desfazer). */
const emit = defineEmits<{ save: [], step: [], undo: [] }>()

const editor = useEditorContext()
const canFont = computed(() => editor.hasFeature('custom_font'))
const canHideBranding = computed(() => editor.hasFeature('hide_branding'))
/** Combinação, fundo e formato da foto: um toque muda tudo, e o Desfazer volta. */
const quickTheme = computed({
  get: () => theme.value,
  set: (next: Theme) => {
    if (JSON.stringify(theme.value) === JSON.stringify(next)) return
    emit('step')
    theme.value = next
  },
})

// As fontes de exemplo (10 famílias) só são baixadas quando a pessoa abre os ajustes.
const showFine = ref(false)
const fineColors = useTemplateRef<HTMLElement>('fineColors')

/** "Cor ou degradê", na parte Fundo: abre os ajustes finos já no lugar certo. */
async function openColors(): Promise<void> {
  showFine.value = true
  await nextTick()
  const el = fineColors.value
  if (!el) return
  // Abaixo do que está fixo no topo (menu e prévia do celular).
  const preview = document.querySelector('[data-testid="mini-preview"]')
    ?? document.querySelector('[data-testid="assist-banner"]')
  const covered = (preview ? preview.getBoundingClientRect().bottom : 64) + 16
  window.scrollBy({ top: el.getBoundingClientRect().top - covered, behavior: 'instant' })
  el.focus({ preventScroll: true })
}

const showLevel = computed({
  get: () => Boolean(theme.value.show_level),
  set: (value: boolean) => {
    theme.value.show_level = value
  },
})

function setBranding(hidden: boolean): void {
  if (editor.deny(hidden && !canHideBranding.value)) return
  const { hide_branding: _old, ...rest } = theme.value
  theme.value = hidden ? { ...rest, hide_branding: true } : rest
}

function toggleFont(font: string): void {
  const active = theme.value.font === font
  if (editor.deny(!active && !canFont.value)) return
  theme.value.font = active ? undefined : font
}

const buttonStyles = [
  { value: 'rounded', label: 'Arredondado' },
  { value: 'square', label: 'Reto' },
  { value: 'pill', label: 'Pílula' },
] as const

const iconPositions = [
  { value: 'inline', label: 'Ao lado do texto' },
  { value: 'fixed', label: 'Fixo no início' },
] as const

const textAligns = [
  { value: 'left', label: 'Esquerda', icon: 'i-lucide-align-left' },
  { value: 'center', label: 'Centro', icon: 'i-lucide-align-center' },
  { value: 'right', label: 'Direita', icon: 'i-lucide-align-right' },
] as const

// Amostras das fontes: só quando a pessoa abre os ajustes finos.
useHead(computed(() => ({
  link: showFine.value
    ? [
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Poppins:wght@400;500;600&family=Playfair+Display:wght@400;500;600&family=Raleway:wght@400;500;600&family=Oswald:wght@400;500;600&family=Lora:wght@400;500;600&family=Space+Grotesk:wght@400;500;600&family=Josefin+Sans:wght@400;500;600&family=Caveat:wght@400;500;600;700&family=Pacifico&display=swap',
        },
      ]
    : [],
})))

const FONTS = [
  { value: 'Inter', label: 'Inter', hint: 'moderno' },
  { value: 'Poppins', label: 'Poppins', hint: 'arredondada' },
  { value: 'Playfair Display', label: 'Playfair', hint: 'editorial' },
  { value: 'Raleway', label: 'Raleway', hint: 'elegante' },
  { value: 'Oswald', label: 'Oswald', hint: 'compacta' },
  { value: 'Lora', label: 'Lora', hint: 'literária' },
  { value: 'Space Grotesk', label: 'Space Grotesk', hint: 'técnica' },
  { value: 'Josefin Sans', label: 'Josefin', hint: 'geométrica' },
  { value: 'Caveat', label: 'Caveat', hint: 'manuscrita' },
  { value: 'Pacifico', label: 'Pacifico', hint: 'casual' },
]
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-palette" class="size-4 text-gray-500" />
        <h2 class="font-display font-semibold">Aparência</h2>
        <UButton
          v-if="canUndo"
          size="xs"
          variant="subtle"
          color="neutral"
          icon="i-lucide-undo-2"
          class="ml-auto"
          @click="emit('undo')"
        >
          Desfazer
        </UButton>
      </div>
    </template>

    <div class="space-y-6">
      <PhotoShapePicker v-model="quickTheme" :avatar-url="avatarUrl" />
      <KitPicker v-model="quickTheme" v-model:filter="filter" :template="template" />
      <BackgroundPicker v-model="quickTheme" v-model:filter="filter" :template="template" @colors="openColors" />

      <!-- Ajustes finos: para quem quer mexer em cada detalhe. -->
      <div class="rounded-xl border border-gray-200 dark:border-gray-700">
      <button
        type="button"
        class="flex w-full items-center gap-3 rounded-xl p-3.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        :aria-expanded="showFine"
        aria-controls="fine-tuning"
        @click="showFine = !showFine"
      >
        <UIcon name="i-lucide-sliders-horizontal" class="size-5 shrink-0 text-gray-500" aria-hidden="true" />
        <span class="min-w-0 flex-1">
          <span class="block text-sm font-medium">Ajustes finos</span>
          <span class="block text-xs text-gray-500 dark:text-gray-400">Cor do fundo, dos botões e do texto, fonte e mais</span>
        </span>
        <UIcon name="i-lucide-chevron-down" class="size-5 shrink-0 text-gray-500 transition-transform" :class="{ 'rotate-180': showFine }" aria-hidden="true" />
      </button>

      <div v-if="showFine" id="fine-tuning" class="space-y-5 border-t border-gray-200 p-3.5 dark:border-gray-700">
      <div ref="fineColors" tabindex="-1" class="outline-none">
        <FineBackground v-model="quickTheme" :template="template" />
      </div>

      <!-- Botões -->
      <div class="border-t border-gray-100 pt-4 dark:border-gray-800">
        <p class="mb-2 text-sm font-medium">Estilo do botão</p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="s in buttonStyles"
            :key="s.value"
            size="sm"
            :variant="(theme.button_style || 'rounded') === s.value ? 'solid' : 'subtle'"
            :color="(theme.button_style || 'rounded') === s.value ? 'primary' : 'neutral'"
            @click="theme.button_style = s.value"
          >
            {{ s.label }}
          </UButton>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ColorField v-model="theme.button_color" label="Cor do botão" />
        <ColorField v-model="theme.button_text_color" label="Texto do botão" />
        <ColorField v-model="theme.text_color" label="Cor do texto" />
      </div>

      <!-- Ícone do botão -->
      <div>
        <p class="mb-2 text-sm font-medium">Ícone do botão</p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="o in iconPositions"
            :key="o.value"
            size="sm"
            :variant="(theme.button_icon_position || 'inline') === o.value ? 'solid' : 'subtle'"
            :color="(theme.button_icon_position || 'inline') === o.value ? 'primary' : 'neutral'"
            @click="theme.button_icon_position = o.value"
          >
            {{ o.label }}
          </UButton>
        </div>
      </div>

      <!-- Alinhamento do texto -->
      <div>
        <p class="mb-2 text-sm font-medium">Alinhamento do texto</p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="a in textAligns"
            :key="a.value"
            size="sm"
            :icon="a.icon"
            :aria-label="a.label"
            :variant="(theme.button_text_align || 'center') === a.value ? 'solid' : 'subtle'"
            :color="(theme.button_text_align || 'center') === a.value ? 'primary' : 'neutral'"
            @click="theme.button_text_align = a.value"
          >
            {{ a.label }}
          </UButton>
        </div>
      </div>

      <!-- Fonte (premium: dá para experimentar, o aviso vem ao salvar) -->
      <div class="border-t border-gray-100 pt-4 dark:border-gray-800">
        <div class="mb-2 flex items-center gap-2">
          <p class="text-sm font-medium">Fonte</p>
          <UBadge v-if="!canFont" color="primary" variant="subtle" size="sm">Premium</UBadge>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="f in FONTS"
            :key="f.value"
            type="button"
            class="flex flex-col rounded-lg border px-3 py-2.5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            :class="
              theme.font === f.value
                ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-500/30 dark:bg-primary-950/30'
                : 'border-gray-200 hover:border-gray-300 dark:border-gray-700'
            "
            :style="{ fontFamily: `'${f.value}', sans-serif` }"
            :aria-disabled="editor.assisted && !canFont && theme.font !== f.value ? true : undefined"
            @click="toggleFont(f.value)"
          >
            <span class="text-sm font-medium leading-tight">{{ f.label }}</span>
            <span class="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{{ f.hint }}</span>
          </button>
        </div>
        <p v-if="theme.font" class="mt-2 text-xs text-gray-500 dark:text-gray-400">
          Ativa: <strong>{{ theme.font }}</strong>. Clique novamente para remover.
        </p>
      </div>

      <!-- Nível (todos os planos, opt-in) -->
      <div class="flex items-center justify-between gap-4 rounded-lg" data-testid="show-level">
        <div>
          <p class="text-sm font-medium">Mostrar nível e XP</p>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            Sua página ganha XP com visitas e cliques. Deixe visível só se quiser.
          </p>
        </div>
        <USwitch v-model="showLevel" aria-label="Mostrar nível e XP na página pública" />
      </div>

      <!-- Branding (premium) -->
      <div
        class="flex items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800"
      >
        <div>
          <p class="flex items-center gap-2 font-medium">
            Ocultar "feito com LinkLand"
            <UBadge v-if="!canHideBranding" color="primary" variant="subtle" size="sm">
              Gamer
            </UBadge>
          </p>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            Remove a assinatura no rodapé da página.
          </p>
        </div>
        <USwitch
          :model-value="!!theme.hide_branding"
          aria-label="Ocultar a assinatura do LinkLand"
          @update:model-value="setBranding"
        />
      </div>

      </div>
      </div>

      <div v-if="!editor.assisted" class="flex justify-end">
        <UButton :loading="saving" icon="i-lucide-save" @click="emit('save')">
          Salvar aparência
        </UButton>
      </div>
    </div>
  </UCard>
</template>
