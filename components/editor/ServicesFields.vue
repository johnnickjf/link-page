<script setup lang="ts">
import type { ServicesForm } from '~/types/api'

const form = defineModel<ServicesForm>({ required: true })
const auth = useAuthStore()
const { open: openPremiumUpsell } = usePremiumUpsell()

const max = computed(() => (auth.hasFeature('services_unlimited') ? PAID_SERVICES : FREE_SERVICES))
const canBook = computed(() => auth.hasFeature('service_booking'))

function add(): void {
  if (form.value.items.length >= max.value) {
    if (max.value === FREE_SERVICES) openPremiumUpsell('premium')
    return
  }
  form.value.items.push({ name: '', price: '', details: '' })
}

function toggleBooking(value: boolean): void {
  if (value && !canBook.value) openPremiumUpsell('premium')
  else form.value.booking = value
}
</script>

<template>
  <div class="space-y-4">
    <UFormField label="Seu WhatsApp" hint="com DDD">
      <UInput v-model="form.phone" inputmode="tel" placeholder="(11) 99999-8888" class="w-full" />
    </UFormField>
    <UFormField label="Título (opcional)">
      <UInput v-model="form.title" maxlength="60" placeholder="Serviços" class="w-full" />
    </UFormField>

    <div
      v-for="(item, i) in form.items"
      :key="i"
      class="space-y-2 rounded-lg border border-gray-200 p-3 dark:border-gray-700"
      data-testid="service-row"
    >
      <div class="flex items-center gap-2">
        <UInput v-model="item.name" maxlength="60" placeholder="Corte" class="min-w-0 flex-1" :aria-label="`Nome do serviço ${i + 1}`" />
        <UInput v-model="item.price" inputmode="decimal" placeholder="40" class="w-24 shrink-0" :aria-label="`Preço do serviço ${i + 1}`">
          <template #leading><span class="text-sm text-gray-600 dark:text-gray-400">R$</span></template>
        </UInput>
        <UButton
          v-if="form.items.length > 1"
          icon="i-lucide-x"
          size="sm"
          variant="ghost"
          color="neutral"
          :aria-label="`Remover serviço ${i + 1}`"
          @click="form.items.splice(i, 1)"
        />
      </div>
      <UInput v-model="item.details" maxlength="80" placeholder="Detalhe (opcional). Ex.: 40 minutos" class="w-full" :aria-label="`Detalhe do serviço ${i + 1}`" />
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <UButton
        variant="subtle"
        color="neutral"
        size="sm"
        icon="i-lucide-plus"
        data-testid="add-service"
        :disabled="form.items.length >= PAID_SERVICES"
        @click="add"
      >
        Adicionar serviço
      </UButton>
      <span class="text-xs text-gray-600 dark:text-gray-400">{{ form.items.length }} de {{ max }}</span>
    </div>

    <div class="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
      <USwitch
        :model-value="form.booking"
        label="Perguntar o dia e o período"
        description="O visitante escolhe, e o WhatsApp abre com o pedido pronto. Você confirma o horário na conversa."
        data-testid="service-booking"
        @update:model-value="toggleBooking"
      />
      <UBadge v-if="!canBook" class="mt-2" color="primary" variant="subtle">Premium</UBadge>
    </div>
  </div>
</template>
