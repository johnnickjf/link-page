<script setup lang="ts">
// Campos do e-mail de convite (cupom, assunto, mensagem e botão). Usado na
// tela de escrever e no editor de modelos.
import type { InviteContent, InviteCoupon, InviteTarget } from '~/types/api'

const content = defineModel<InviteContent>({ required: true })

const { listInviteCoupons } = useAdminApi()
const coupons = ref<InviteCoupon[]>([])
const couponsLoading = ref(false)
const couponsLoaded = ref(false)

async function loadCoupons(refresh = false): Promise<void> {
  couponsLoading.value = true
  try {
    coupons.value = await listInviteCoupons(refresh)
  } catch {
    coupons.value = []
  } finally {
    couponsLoading.value = false
    couponsLoaded.value = true
  }
}
onMounted(() => loadCoupons())

// O select não aceita valor vazio: "Sem cupom" usa um marcador.
const NONE = '__none__'
const couponItems = computed(() => {
  const items = [{ label: 'Sem cupom', value: NONE }]
  for (const c of coupons.value) {
    items.push({ label: c.discount ? `${c.code} · ${c.discount}` : c.code, value: c.code })
  }
  const current = content.value.coupon
  if (current && couponsLoaded.value && !coupons.value.some((c) => c.code === current)) {
    items.push({ label: `${current} · não está ativo na Stripe`, value: current })
  }
  return items
})
const couponModel = computed({
  get: () => content.value.coupon || NONE,
  set: (v: string) => {
    content.value.coupon = v === NONE ? null : v
  },
})
// Sem Stripe (ex.: dev sem chave), o cupom é digitado.
const typedCoupon = computed({
  get: () => content.value.coupon ?? '',
  set: (v: string) => {
    content.value.coupon = v.trim().toUpperCase() || null
  },
})

const targetItems = (Object.keys(inviteTargetLabel) as InviteTarget[]).map((value) => ({
  label: inviteTargetLabel[value],
  value,
}))

// Insere a variável onde está o cursor da mensagem.
const messageField = ref<{ textareaRef?: HTMLTextAreaElement } | null>(null)
function insertVariable(variable: string): void {
  const el = messageField.value?.textareaRef
  const text = content.value.message
  const start = el?.selectionStart ?? text.length
  const end = el?.selectionEnd ?? text.length
  content.value.message = text.slice(0, start) + variable + text.slice(end)
  nextTick(() => {
    el?.focus()
    el?.setSelectionRange(start + variable.length, start + variable.length)
  })
}
</script>

<template>
  <div class="space-y-4">
    <UFormField label="Cupom" help="O link do botão já leva o cupom. Ele vale só no plano mensal.">
      <div class="flex gap-2">
        <UInput
          v-if="couponsLoaded && coupons.length === 0"
          v-model="typedCoupon"
          placeholder="Código do cupom (ex.: FULANO)"
          class="w-full"
          data-testid="invite-coupon-input"
        />
        <ClientOnly v-else>
          <USelectMenu
            v-model="couponModel"
            :items="couponItems"
            value-key="value"
            :loading="couponsLoading"
            :search-input="{ placeholder: 'Buscar cupom…' }"
            class="w-full"
            aria-label="Cupom"
            data-testid="invite-coupon"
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
            :loading="couponsLoading"
            @click="loadCoupons(true)"
          />
        </UTooltip>
      </div>
    </UFormField>

    <UFormField label="Assunto" required>
      <UInput v-model="content.subject" maxlength="150" class="w-full" data-testid="invite-subject" />
    </UFormField>

    <UFormField label="Mensagem" required>
      <UTextarea
        ref="messageField"
        v-model="content.message"
        :rows="12"
        autoresize
        :maxrows="30"
        maxlength="5000"
        class="w-full"
        data-testid="invite-message"
      />
      <template #help>
        <div class="flex flex-wrap items-center gap-1.5">
          <span>Inserir:</span>
          <UButton
            v-for="v in inviteVariables"
            :key="v"
            size="xs"
            color="neutral"
            variant="subtle"
            class="font-mono"
            @click="insertVariable(v)"
          >
            {{ v }}
          </UButton>
        </div>
        <p class="mt-1.5">
          Use **assim** para negrito e uma linha em branco para separar parágrafos.
          Sem cupom, os parágrafos com {cupom} ou {desconto} saem do e-mail.
        </p>
      </template>
    </UFormField>

    <div class="grid gap-4 sm:grid-cols-2">
      <UFormField label="Texto do botão" required>
        <UInput v-model="content.cta_label" maxlength="60" class="w-full" />
      </UFormField>
      <UFormField label="O botão leva para">
        <ClientOnly>
          <USelect v-model="content.cta_target" :items="targetItems" class="w-full" />
          <template #fallback>
            <USkeleton class="h-8 w-full" />
          </template>
        </ClientOnly>
      </UFormField>
    </div>
  </div>
</template>
