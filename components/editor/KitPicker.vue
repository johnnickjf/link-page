<script setup lang="ts">
import type { Theme } from '~/types/api'
import { backgroundThumb } from '~/utils/backgroundArt'
import type { LookFilter } from '~/utils/looks'

// Combinações prontas: um toque troca fundo e botões juntos.
const theme = defineModel<Theme>({ required: true })
/** Sem filtro (tutorial da primeira página), mostra só as de todos os planos. */
const filter = defineModel<LookFilter | undefined>('filter')
const props = defineProps<{ template: string }>()

const active = computed(() => activeKit(theme.value))
const kits = computed(() => KITS.filter((k) => matchesLook(kitLook(k), filter.value ?? 'standard')))
const current = computed(() => KITS.find((k) => k.id === active.value))
const original = computed(() => templateSwatch(props.template))

function thumb(kit: Kit): string {
  const preset = BACKGROUND_PRESETS.find((b) => b.id === kit.background)
  return backgroundThumb(kit.background, preset?.base ?? '#fff')
}
const auth = useAuthStore()
const { open: openPremiumUpsell } = usePremiumUpsell()
const plan = (kit: Kit) => kitLook(kit).plan
const isLocked = (kit: Kit) => plan(kit) !== 'free' && !auth.hasFeature(`background:${kit.background}`)
function choose(kit: Kit): void {
  if (isLocked(kit)) {
    openPremiumUpsell(plan(kit) === 'gamer' ? 'gamer' : 'premium')
    return
  }
  theme.value = applyKit(theme.value, kit)
}
const RADIUS = { pill: '9999px', rounded: '5px', square: '2px' }
</script>

<template>
  <div data-look-section>
    <h3 id="kits-title" class="text-sm font-medium">Combinações prontas</h3>
    <p class="text-xs text-gray-500 dark:text-gray-400">Um toque muda o fundo e os botões. Funciona em qualquer tema.</p>
    <LookCurrent
      v-if="filter"
      v-model:filter="filter"
      class="mt-0.5"
      :name="active === '' ? 'Original' : current?.name ?? 'cores que você escolheu'"
      :look="current && kitLook(current)"
    />
    <div role="radiogroup" aria-labelledby="kits-title" class="mt-3 grid grid-cols-4 gap-x-2 gap-y-3" data-testid="kits">
      <button type="button" role="radio" :aria-checked="active === ''" class="look-option group" @click="theme = applyKit(theme, null)">
        <span class="look-circle" :class="{ 'look-circle--on': active === '' }">
          <span class="flex size-full flex-col items-center justify-center gap-1 rounded-full" :style="{ background: original.bg, boxShadow: original.ring ? `inset 0 0 0 1px ${original.ring}` : undefined }">
            <span v-for="i in 2" :key="i" class="h-2 w-8 rounded-sm" :style="{ background: original.bar }" />
          </span>
        </span>
        <span class="look-label">Original</span>
      </button>
      <button
        v-for="kit in kits"
        :key="kit.id"
        type="button"
        role="radio"
        :aria-checked="active === kit.id"
        class="look-option group"
        :data-kit="kit.id"
        @click="choose(kit)"
      >
        <span class="look-circle" :class="{ 'look-circle--on': active === kit.id }">
          <span class="flex size-full flex-col items-center justify-center gap-1 rounded-full" :style="{ background: thumb(kit) }">
            <span v-for="i in 2" :key="i" class="h-2.5 w-9 shadow-sm" :style="{ background: kit.button, borderRadius: RADIUS[kit.style] }" />
          </span>
        </span>
        <span class="look-label">{{ kit.name }}</span>
        <LookPlanTag v-if="isLocked(kit)" :plan="plan(kit)" />
      </button>
    </div>
    <LookNext v-if="filter" v-model="filter" />
  </div>
</template>
