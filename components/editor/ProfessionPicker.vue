<script setup lang="ts">
import type { Look } from '~/utils/paidLook'
import type { Profession, ProfessionLook } from '~/utils/professions'
import { backgroundThumb } from '~/utils/backgroundArt'

/**
 * Modelos por área: a pessoa toca na profissão dela e já vê o resultado, numa versão
 * grátis e numa Premium. É só visual. Os serviços são um passo à parte, que ela confere
 * antes de entrar na página.
 */
const look = defineModel<Look>({ required: true })
/** Área escolhida. Sem valor, descobre pelo visual em uso. */
const chosen = defineModel<Profession | undefined>('profession')
const props = defineProps<{ hasServices?: boolean, compact?: boolean }>()
const emit = defineEmits<{ services: [profession: Profession] }>()

const editor = useEditorContext()
const VERSIONS = [
  { id: 'free', label: 'Versão grátis' },
  { id: 'premium', label: 'Versão Premium' },
] as const
type Version = (typeof VERSIONS)[number]['id']

function matches(option: ProfessionLook): boolean {
  return look.value.template === option.template
    && activeKit(look.value.theme) === (option.kit ?? '')
    && (look.value.theme.font ?? '') === (option.font ?? '')
}
if (!chosen.value) chosen.value = PROFESSIONS.find((p) => matches(p.free) || matches(p.premium))
const version = computed<Version | null>(() => {
  if (!chosen.value) return null
  return matches(chosen.value.premium) ? 'premium' : matches(chosen.value.free) ? 'free' : null
})

const canPremium = (p: Profession) => editor.hasFeature(`template:${p.premium.template}`)
function apply(option: ProfessionLook): void {
  look.value = applyProfession(look.value.theme, option)
}
function pick(p: Profession, id: Version): void {
  if (!editor.deny(id === 'premium' && !canPremium(p))) apply(p[id])
}
const versions = useTemplateRef<HTMLElement>('versions')
async function choose(p: Profession): Promise<void> {
  chosen.value = p
  apply(!props.compact && canPremium(p) ? p.premium : p.free)
  // As versões ficam embaixo da lista: aparecem inteiras, acima da barra de salvar.
  await nextTick()
  versions.value?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}

/** Miniatura: o fundo e os botões da versão. */
function thumb(option: ProfessionLook): { bg: string, bar: string } {
  const kit = KITS.find((k) => k.id === option.kit)
  const preset = BACKGROUND_PRESETS.find((b) => b.id === kit?.background)
  if (!kit || !preset) return templateSwatch(option.template)
  return { bg: backgroundThumb(preset.id, preset.base), bar: kit.button }
}
</script>

<template>
  <div data-testid="profession-picker">
    <div role="radiogroup" aria-label="Sua área" class="grid grid-cols-2 gap-2">
      <button
        v-for="p in PROFESSIONS"
        :key="p.id"
        type="button"
        role="radio"
        :aria-checked="chosen?.id === p.id"
        :data-profession="p.id"
        class="flex min-h-12 items-center gap-2 rounded-xl border px-3 py-2 text-left text-[13px] font-medium leading-tight transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        :class="chosen?.id === p.id
          ? 'border-primary-600 bg-primary-50 text-primary-900 ring-1 ring-primary-600 dark:border-primary-400 dark:bg-primary-950 dark:text-primary-100 dark:ring-primary-400'
          : 'border-gray-200 hover:border-gray-400 dark:border-gray-700 dark:hover:border-gray-500'"
        @click="choose(p)"
      >
        <UIcon :name="p.icon" class="size-5 shrink-0" aria-hidden="true" />
        <span class="min-w-0">{{ p.name }}</span>
      </button>
    </div>

    <div v-if="chosen && !compact" ref="versions" class="mt-4 scroll-mb-24 space-y-4">
      <div role="radiogroup" :aria-label="`Modelo para ${chosen.name}`" class="grid grid-cols-2 gap-3">
        <button
          v-for="v in VERSIONS"
          :key="v.id"
          type="button"
          role="radio"
          :aria-checked="version === v.id"
          class="look-option"
          :data-version="v.id"
          :aria-disabled="editor.assisted && v.id === 'premium' && !canPremium(chosen) ? true : undefined"
          @click="pick(chosen, v.id)"
        >
          <span class="look-tile" :class="{ 'look-tile--on': version === v.id }">
            <span class="flex size-full flex-col items-center justify-center gap-1.5" :style="{ background: thumb(chosen[v.id]).bg }">
              <span v-for="i in 2" :key="i" class="h-3 w-20 rounded-sm shadow-sm" :style="{ background: thumb(chosen[v.id]).bar }" />
            </span>
          </span>
          <span class="look-label">{{ v.label }}</span>
          <LookPlanTag v-if="v.id === 'premium' && !canPremium(chosen)" plan="premium" />
        </button>
      </div>
      <div v-if="!hasServices" class="flex flex-col gap-2 rounded-xl bg-gray-50 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:bg-gray-800/60">
        <p class="text-sm text-gray-700 dark:text-gray-200">
          Quer mostrar o que você faz, com preço e pedido no WhatsApp?
        </p>
        <UButton size="sm" variant="subtle" icon="i-lucide-tags" class="min-h-10 shrink-0 justify-center" data-testid="profession-services" @click="emit('services', chosen)">
          Colocar meus serviços
        </UButton>
      </div>
    </div>
  </div>
</template>
