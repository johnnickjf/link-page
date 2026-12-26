<script setup lang="ts">
// Free e Premium lado a lado, na home e nas páginas por profissão. `model` leva o modelo
// da profissão para o cadastro.
const props = defineProps<{ model?: string }>()

const signup = computed(() => (props.model ? `/register?modelo=${props.model}` : '/register'))
const premiumTo = computed(() =>
  `/register?${props.model ? `modelo=${props.model}&` : ''}referral_code=${FIRST_MONTH_COUPON}`,
)
</script>

<template>
  <div class="grid items-stretch gap-4 lg:grid-cols-2">
    <!-- Free (no celular vem depois do Premium) -->
    <div class="order-2 flex flex-col rounded-3xl bg-white p-6 shadow-sm sm:p-8 lg:order-none">
      <p class="font-semibold text-gray-700">Free</p>
      <p class="mt-1 font-headline text-4xl font-bold tracking-tight">R$0</p>
      <p class="mt-2 text-sm text-gray-700">Sem cartão de crédito e sem prazo</p>
      <ul class="mt-6 flex-1 space-y-3">
        <li v-for="f in HOME_FREE_FEATURES" :key="f" class="flex items-start gap-2.5">
          <UIcon name="i-lucide-circle-check" class="mt-1 size-4 shrink-0 text-primary-600" aria-hidden="true" />
          <span class="text-gray-800">{{ f }}</span>
        </li>
      </ul>
      <UButton :to="signup" block size="xl" variant="outline" class="mt-8 min-h-12 font-semibold">
        Começar grátis
      </UButton>
    </div>

    <!-- Premium (aparece primeiro no celular) -->
    <div class="order-1 flex flex-col rounded-3xl bg-primary-700 p-6 text-white sm:p-8 lg:order-none">
      <div class="flex items-center justify-between gap-3">
        <p class="font-semibold">Premium</p>
        <span class="rounded-full bg-pink-200 px-3 py-1 text-xs font-bold text-gray-950">Mais completo</span>
      </div>
      <p class="mt-1 font-headline text-4xl font-bold tracking-tight">
        R${{ brl(PREMIUM_PRICE_FIRST_MONTH) }}<span class="font-sans text-base font-normal tracking-normal text-white/95"> no primeiro mês</span>
      </p>
      <p class="mt-2 text-sm text-white/95">
        R${{ brl(PREMIUM_PRICE_MONTHLY) }}/mês nos meses seguintes · cancele quando quiser
      </p>
      <ul class="mt-6 flex-1 space-y-3">
        <li v-for="f in HOME_PREMIUM_FEATURES" :key="f" class="flex items-start gap-2.5">
          <UIcon name="i-lucide-circle-check" class="mt-1 size-4 shrink-0 text-pink-300" aria-hidden="true" />
          <span>{{ f }}</span>
        </li>
      </ul>
      <!-- O ?referral_code é capturado pelo watcher global (app.vue) e
           salvo no localStorage: o cadastro já nasce com o cupom. -->
      <UButton
        :to="premiumTo"
        block
        size="xl"
        color="neutral"
        class="mt-8 min-h-12 bg-white font-semibold text-primary-800 hover:bg-primary-50 active:bg-primary-100"
      >
        Experimentar o Premium
      </UButton>
    </div>
  </div>
</template>
