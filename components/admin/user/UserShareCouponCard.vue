<script setup lang="ts">
import type { AdminUser, ShareCoupon } from '~/types/api'

// O cupom que a pessoa DIVULGA: vai no botão "Convidar" das páginas dela. O que ela
// usa ao assinar fica no cartão ao lado (UserCouponCard).
const props = defineProps<{ user: AdminUser }>()

const admin = useAdminApi()
const toast = useToast()
const { copied, copy } = useCopy()

const saved = ref<ShareCoupon | null>(null)
const coupon = ref<string | null>(null)
const failed = ref(false)
const saving = ref(false)

async function load(): Promise<void> {
  failed.value = false
  try {
    saved.value = await admin.getShareCoupon(props.user.id)
    coupon.value = saved.value.coupon
  } catch {
    failed.value = true
  }
}
onMounted(load)

async function save(): Promise<void> {
  saving.value = true
  try {
    saved.value = await admin.setShareCoupon(props.user.id, coupon.value)
    coupon.value = saved.value.coupon
    toast.add({ title: saved.value.coupon ? 'Cupom de divulgação salvo' : 'Cupom de divulgação removido', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Não foi possível salvar o cupom', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    saving.value = false
  }
}

const link = computed(() =>
  saved.value?.coupon ? couponUrl(window.location.origin, saved.value.coupon) : '',
)
const results = computed(() => {
  const { signups = 0, subscribers = 0 } = saved.value ?? {}
  return `${signups} ${signups === 1 ? 'cadastro' : 'cadastros'} com este cupom, ${subscribers} ${subscribers === 1 ? 'assina' : 'assinam'} hoje`
})
</script>

<template>
  <UCard data-testid="share-coupon">
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-megaphone" class="size-4 text-gray-600" />
        <h2 class="font-display font-semibold">Cupom de divulgação</h2>
      </div>
    </template>
    <div v-if="failed" class="flex items-center justify-between gap-3 text-sm">
      <p>Não foi possível carregar o cupom.</p>
      <UButton size="sm" variant="subtle" color="neutral" @click="load">Tentar de novo</UButton>
    </div>
    <USkeleton v-else-if="!saved" class="h-20 w-full" />
    <div v-else class="space-y-3">
      <CouponSelect v-model="coupon" testid="share-coupon-select" label="Cupom de divulgação" />
      <p class="text-xs text-gray-600 dark:text-gray-400">
        O cupom que esta pessoa divulga. O botão “Convidar” das páginas dela passa a usar este cupom, em vez do geral.
      </p>
      <div class="flex justify-end">
        <UButton :loading="saving" :disabled="coupon === saved.coupon" icon="i-lucide-save" size="sm" @click="save">
          Salvar cupom
        </UButton>
      </div>

      <div v-if="saved.coupon" class="space-y-3 border-t border-gray-100 pt-3 text-sm dark:border-gray-800">
        <UAlert
          v-if="saved.active === false"
          color="warning"
          variant="soft"
          icon="i-lucide-triangle-alert"
          title="Este cupom não está ativo na Stripe"
          description="Enquanto isso, o convite das páginas dela usa o cupom geral."
        />
        <div>
          <p class="font-medium">Link para divulgar</p>
          <div class="mt-1 flex items-center gap-2">
            <span class="min-w-0 flex-1 break-all text-gray-600 dark:text-gray-400" data-testid="share-coupon-link">{{ link }}</span>
            <UButton
              size="sm"
              variant="subtle"
              color="neutral"
              :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
              @click="copy(link)"
            >
              {{ copied ? 'Copiado' : 'Copiar' }}
            </UButton>
          </div>
        </div>
        <p data-testid="share-coupon-results">{{ results }}</p>
      </div>
    </div>
  </UCard>
</template>
