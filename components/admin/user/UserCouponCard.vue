<script setup lang="ts">
import type { AdminUser } from '~/types/api'

// O cupom ligado à conta (`referral_code`), de quem indicou ou de uma parceria.
const props = defineProps<{ user: AdminUser }>()
const emit = defineEmits<{ updated: [user: AdminUser] }>()

const admin = useAdminApi()
const toast = useToast()

const referralCodeInput = ref(props.user.referral_code ?? '')
const savingReferralCode = ref(false)
async function saveReferralCode(): Promise<void> {
  savingReferralCode.value = true
  try {
    const saved = await admin.setReferralCode(props.user.id, {
      referral_code: referralCodeInput.value.trim() || null,
    })
    referralCodeInput.value = saved.referral_code ?? ''
    emit('updated', saved)
    toast.add({ title: 'Cupom atualizado', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Não foi possível salvar o cupom', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    savingReferralCode.value = false
  }
}
function removeReferralCode(): void {
  referralCodeInput.value = ''
  saveReferralCode()
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-tag" class="size-4 text-gray-600" />
        <h2 class="font-display font-semibold">Cupom da pessoa</h2>
      </div>
    </template>
    <div class="space-y-3">
      <UFormField label="Cupom" hint="Salvo em maiúsculas">
        <UInput
          v-model="referralCodeInput"
          placeholder="Ex.: DRUMONT"
          class="w-full uppercase placeholder:normal-case"
        />
      </UFormField>
      <p class="text-xs text-gray-600 dark:text-gray-400">
        O cupom que ela usa ao assinar. Preencha aqui se ela esqueceu de informar no cadastro.
      </p>
      <div class="flex justify-end gap-2">
        <UButton
          v-if="user.referral_code"
          variant="ghost"
          color="neutral"
          size="sm"
          :disabled="savingReferralCode"
          @click="removeReferralCode"
        >
          Remover
        </UButton>
        <UButton :loading="savingReferralCode" icon="i-lucide-save" size="sm" @click="saveReferralCode">
          Salvar
        </UButton>
      </div>
    </div>
  </UCard>
</template>
