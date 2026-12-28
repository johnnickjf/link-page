<script setup lang="ts">
import type { AdminUser } from '~/types/api'

const props = defineProps<{ user: AdminUser }>()
const emit = defineEmits<{ sent: [] }>()

const admin = useAdminApi()
const toast = useToast()

const inviting = ref(false)
async function sendInvite(): Promise<void> {
  inviting.value = true
  try {
    await admin.sendPremiumInvite(props.user.id)
    toast.add({ title: 'Convite enviado com sucesso', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro ao enviar convite', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    inviting.value = false
    emit('sent')
  }
}
</script>

<template>
  <UCard>
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="text-sm">
        <h2 class="font-display font-semibold">Convidar para o Premium</h2>
        <p class="mt-0.5 text-gray-600 dark:text-gray-400">Manda na hora um e-mail pronto, convidando a pessoa a assinar.</p>
      </div>
      <UButton class="shrink-0 justify-center" variant="subtle" icon="i-lucide-sparkles" :loading="inviting" @click="sendInvite">Enviar convite</UButton>
    </div>
  </UCard>
</template>
