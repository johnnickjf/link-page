<script setup lang="ts">
import type { InviteCoupon } from '~/types/api'

// Escolhe um dos cupons ativos na Stripe (ou nenhum).
withDefaults(defineProps<{ testid?: string; label?: string }>(), {
  testid: 'coupon',
  label: 'Cupom',
})
const coupon = defineModel<string | null>({ required: true })

const { listInviteCoupons } = useAdminApi()
const coupons = ref<InviteCoupon[]>([])
const loading = ref(false)
const loaded = ref(false)

async function load(refresh = false): Promise<void> {
  loading.value = true
  try {
    coupons.value = await listInviteCoupons(refresh)
  } catch {
    coupons.value = []
  } finally {
    loading.value = false
    loaded.value = true
  }
}
onMounted(() => load())

// O select não aceita valor vazio: "Sem cupom" usa um marcador.
const NONE = '__none__'
const items = computed(() => {
  const list = [{ label: 'Sem cupom', value: NONE }]
  for (const c of coupons.value) {
    list.push({ label: c.discount ? `${c.code} · ${c.discount}` : c.code, value: c.code })
  }
  const current = coupon.value
  if (current && loaded.value && !coupons.value.some((c) => c.code === current)) {
    list.push({ label: `${current} · não está ativo na Stripe`, value: current })
  }
  return list
})
const selected = computed({
  get: () => coupon.value || NONE,
  set: (v: string) => {
    coupon.value = v === NONE ? null : v
  },
})
// Sem Stripe (ex.: dev sem chave), o cupom é digitado.
const typed = computed({
  get: () => coupon.value ?? '',
  set: (v: string) => {
    coupon.value = v.trim().toUpperCase() || null
  },
})
</script>

<template>
  <div class="flex gap-2">
    <UInput
      v-if="loaded && coupons.length === 0"
      v-model="typed"
      placeholder="Código do cupom (ex.: FULANO)"
      class="w-full"
      :aria-label="label"
      :data-testid="`${testid}-input`"
    />
    <ClientOnly v-else>
      <USelectMenu
        v-model="selected"
        :items="items"
        value-key="value"
        :loading="loading"
        :search-input="{ placeholder: 'Buscar cupom…' }"
        class="w-full"
        :aria-label="label"
        :data-testid="testid"
      />
      <template #fallback>
        <USkeleton class="h-8 w-full" />
      </template>
    </ClientOnly>
    <UTooltip text="Atualizar cupons da Stripe">
      <UButton
        icon="i-lucide-refresh-cw"
        color="neutral"
        variant="subtle"
        aria-label="Atualizar cupons da Stripe"
        :loading="loading"
        @click="load(true)"
      />
    </UTooltip>
  </div>
</template>
