<script setup lang="ts">
import type { PaidItem } from '~/utils/paidLook'
import type { PlanOffer } from '~/composables/usePlanOffer'

/**
 * Aparece ao salvar um visual com itens de outro plano. Três telas, uma decisão em cada:
 * assinar; a oferta de primeiro mês (se o servidor abrir uma); o que fazer com o visual.
 * Fechar em qualquer uma volta para a edição sem perder nada.
 */
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ items: PaidItem[], pageId: string, saving?: boolean }>()
const emit = defineEmits<{ saveWithout: [], checkout: [] }>()

const auth = useAuthStore()
const billing = useBilling()
const offers = usePlanOffer()

const step = ref<'plan' | 'offer' | 'keep'>('plan')
const busy = ref(false)
const offer = ref<PlanOffer | null>(null)
const signupPercent = ref<number | null>(null)
const error = ref<string | null>(null)

const plan = computed(() => planFor(props.items))
const planName = computed(() => (plan.value === 'gamer' ? 'Gamer' : 'Premium'))
const monthly = computed(() => (plan.value === 'gamer' ? GAMER_PRICE_MONTHLY : PREMIUM_PRICE_MONTHLY))
/** Quem já assina o Gamer troca de plano, sem passar pela página de pagamento. */
const isUpgrade = computed(() => auth.user?.plan === 'gamer')
/** Desconto que já é da pessoa: cupom do cadastro ou oferta resgatada. */
const owned = computed(() => (offer.value?.redeemed ? offer.value.percent_off : signupPercent.value))
const price = (percent: number) => `R$${brl(firstMonthPrice(monthly.value, percent))}`
const fullPrice = computed(() => `R$${brl(monthly.value)}`)

const extras = computed(() =>
  (plan.value === 'gamer'
    ? ['Até 30 blocos na página', 'Conquistas, gamertag e até 24 jogos', 'Twitch, YouTube e Discord na página']
    : ['A gente monta a sua página, se preferir', 'Serviços com pedido de horário no WhatsApp', 'Todos os temas, fundos e fontes']),
)

// ---- Cronômetro (o prazo de verdade é o do servidor) ----
const left = ref(0)
let deadline = 0
let timer: ReturnType<typeof setInterval> | undefined
function run(seconds: number): void {
  clearInterval(timer)
  deadline = performance.now() + seconds * 1000
  const tick = () => {
    left.value = Math.max(0, Math.ceil((deadline - performance.now()) / 1000))
    if (!left.value) clearInterval(timer)
  }
  tick()
  timer = setInterval(tick, 250)
}
onBeforeUnmount(() => clearInterval(timer))
const clock = computed(() => `${Math.floor(left.value / 60)}:${String(left.value % 60).padStart(2, '0')}`)
const expired = computed(() => step.value === 'offer' && !offer.value?.redeemed && left.value === 0)

watch(open, async (isOpen) => {
  if (!isOpen) {
    clearInterval(timer)
    return
  }
  step.value = 'plan'
  busy.value = false
  error.value = null
  billing.error.value = null
  offer.value = null
  signupPercent.value = null
  if (isUpgrade.value) return
  try {
    const status = await offers.status()
    offer.value = status.offer
    signupPercent.value = status.signup_percent
  } catch {
    // Sem a resposta, o aviso mostra o preço normal.
  }
})

async function subscribe(): Promise<void> {
  error.value = null
  busy.value = true
  emit('checkout') // guarda o rascunho antes de sair da página
  await billing.checkout('monthly', plan.value, props.pageId)
  error.value = billing.error.value
  if (error.value) busy.value = false // sem erro, o navegador já está indo para o pagamento
}
// "Voltar" do navegador pode devolver esta tela como estava, com o botão girando.
const onPageShow = (e: PageTransitionEvent) => {
  if (e.persisted) busy.value = false
}
onMounted(() => window.addEventListener('pageshow', onPageShow))
onBeforeUnmount(() => window.removeEventListener('pageshow', onPageShow))

async function decline(): Promise<void> {
  error.value = null
  if (isUpgrade.value || owned.value) {
    step.value = 'keep'
    return
  }
  busy.value = true
  try {
    offer.value = await offers.start(plan.value)
  } catch {
    offer.value = null
  }
  busy.value = false
  if (offer.value && offer.value.seconds_left > 0) {
    run(offer.value.seconds_left)
    step.value = 'offer'
  } else {
    step.value = 'keep'
  }
}

async function redeem(): Promise<void> {
  error.value = null
  busy.value = true
  try {
    offer.value = await offers.redeem()
  } catch (e) {
    error.value = getApiErrorMessage(e)
    left.value = 0
    busy.value = false
    return
  }
  await subscribe()
}

const title = computed(() => {
  if (step.value === 'offer') return expired.value ? 'O tempo do cupom terminou' : `Comece com ${offer.value?.percent_off}% de desconto`
  if (step.value === 'keep') return 'O que fazer com o visual?'
  return `Salve com o plano ${planName.value}`
})

// Ao trocar de tela, o leitor de tela e o teclado recomeçam do título.
const heading = useTemplateRef<HTMLElement>('heading')
watch(step, async () => {
  await nextTick()
  heading.value?.focus()
})
</script>

<template>
  <UModal v-model:open="open" :title="title" :ui="{ overlay: 'z-[60]', content: 'z-[60]', title: 'text-lg' }">
    <template #body>
      <div ref="heading" tabindex="-1" class="outline-none" :data-step="step" data-testid="plan-save">
        <!-- 1. Assinar -->
        <div v-if="step === 'plan'" class="space-y-4">
          <p class="text-sm text-gray-700 dark:text-gray-200">
            Gostou do resultado? Para publicar assim, falta só o plano. Você escolheu:
          </p>
          <ul class="space-y-2" data-testid="paid-items">
            <li v-for="item in items" :key="item.key" class="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2.5 text-sm dark:border-gray-700">
              <span class="font-medium">{{ item.label }}</span>
              <UBadge color="primary" variant="subtle" size="sm">{{ item.plan === 'gamer' ? 'Gamer' : 'Premium' }}</UBadge>
            </li>
          </ul>
          <div class="rounded-xl bg-primary-50 p-4 dark:bg-primary-950/50">
            <template v-if="owned">
              <p class="font-display text-3xl font-bold text-gray-950 dark:text-white">
                {{ price(owned) }} <span class="text-sm font-medium text-gray-700 dark:text-gray-200">no 1º mês, com seu cupom</span>
              </p>
              <p class="mt-0.5 text-sm text-gray-700 dark:text-gray-200">Depois, {{ fullPrice }}/mês. Cancele quando quiser.</p>
            </template>
            <template v-else>
              <p class="font-display text-3xl font-bold text-gray-950 dark:text-white">
                {{ fullPrice }}<span class="text-sm font-medium text-gray-700 dark:text-gray-200">/mês</span>
              </p>
              <p class="mt-0.5 text-sm text-gray-700 dark:text-gray-200">Cancele quando quiser, sem multa.</p>
            </template>
            <p class="mt-3 text-sm font-medium text-gray-900 dark:text-white">Você também leva:</p>
            <ul class="mt-1.5 space-y-1.5 text-sm text-gray-800 dark:text-gray-100">
              <li v-for="e in extras" :key="e" class="flex items-start gap-2">
                <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-primary-700 dark:text-primary-300" aria-hidden="true" />{{ e }}
              </li>
            </ul>
          </div>
          <p v-if="isUpgrade" class="text-xs text-gray-600 dark:text-gray-300">
            Sua assinatura passa para o Premium agora. A diferença proporcional ao tempo restante é cobrada no cartão da
            assinatura atual, e as próximas renovações seguem o valor do Premium.
          </p>
        </div>

        <!-- 2. Oferta de primeiro mês -->
        <div v-else-if="step === 'offer'" class="space-y-4" data-testid="plan-offer">
          <template v-if="!expired">
            <div class="rounded-xl bg-primary-700 p-5 text-center text-white">
              <p class="text-sm font-medium">Plano {{ planName }} no 1º mês</p>
              <p class="mt-1 flex items-baseline justify-center gap-2.5">
                <s class="text-lg text-white/80"><span class="sr-only">De </span>{{ fullPrice }}</s>
                <strong class="font-display text-5xl font-bold tracking-tight"><span class="sr-only">por </span>{{ price(offer!.percent_off) }}</strong>
              </p>
              <p class="mt-1.5 text-sm">Depois, {{ fullPrice }}/mês. Cancele quando quiser.</p>
            </div>
            <p v-if="offer!.redeemed" class="text-center text-sm font-medium text-gray-900 dark:text-white">
              Cupom resgatado. Ele vale por 24 horas na sua conta.
            </p>
            <p v-else class="flex items-center justify-center gap-2 text-sm text-gray-800 dark:text-gray-100">
              <UIcon name="i-lucide-timer" class="size-4" aria-hidden="true" />
              Seu cupom vale por
              <strong role="timer" class="min-w-12 font-display text-lg tabular-nums" data-testid="offer-clock">{{ clock }}</strong>
            </p>
            <p class="text-center text-sm text-gray-600 dark:text-gray-300">
              O visual que você montou é salvo assim que o pagamento for confirmado.
            </p>
          </template>
          <p v-else class="text-sm text-gray-700 dark:text-gray-200">
            Você ainda pode assinar pelo preço normal, {{ fullPrice }}/mês, e cancelar quando quiser.
          </p>
        </div>

        <!-- 3. Não assinou: o que fazer -->
        <div v-else class="space-y-3">
          <p class="text-sm text-gray-700 dark:text-gray-200">
            Você pode salvar o resto agora. {{ items.length > 1 ? 'Estes itens ficam' : 'Este item fica' }} de fora e
            {{ items.length > 1 ? 'voltam' : 'volta' }} ao que era antes:
          </p>
          <ul class="list-disc space-y-1 pl-5 text-sm font-medium">
            <li v-for="item in items" :key="item.key">{{ item.label }}</li>
          </ul>
          <p class="text-sm text-gray-600 dark:text-gray-300">
            Se preferir continuar editando, seu rascunho fica guardado neste aparelho.
          </p>
        </div>

        <UAlert v-if="error" class="mt-4" role="alert" color="error" variant="soft" icon="i-lucide-triangle-alert" :description="error" />
      </div>
    </template>

    <template #footer>
      <div class="flex w-full flex-col gap-2">
        <template v-if="step === 'plan'">
          <UButton block size="lg" :loading="busy" data-testid="plan-subscribe" @click="subscribe">
            {{ isUpgrade ? 'Mudar para o Premium e salvar' : owned ? `Assinar por ${price(owned)} e salvar` : 'Assinar e salvar meu visual' }}
          </UButton>
          <UButton block size="lg" color="neutral" variant="ghost" :disabled="busy" data-testid="plan-decline" @click="decline">Agora não</UButton>
        </template>
        <template v-else-if="step === 'offer'">
          <UButton v-if="!expired" block size="lg" :loading="busy" data-testid="offer-redeem" @click="redeem">
            {{ offer!.redeemed ? 'Ir para o pagamento' : 'Resgatar cupom e assinar' }}
          </UButton>
          <UButton v-else block size="lg" :loading="busy" @click="subscribe">Assinar por {{ fullPrice }}/mês</UButton>
          <UButton block size="lg" color="neutral" variant="ghost" :disabled="busy" @click="step = 'keep'">Não, obrigado</UButton>
        </template>
        <template v-else>
          <UButton block size="lg" color="neutral" variant="subtle" :loading="saving" data-testid="save-without" @click="emit('saveWithout')">Salvar sem os itens pagos</UButton>
          <UButton block size="lg" @click="open = false">Continuar editando</UButton>
        </template>
      </div>
    </template>
  </UModal>
</template>
