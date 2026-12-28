<script setup lang="ts">
import type { AdminUser, ModerationPayload } from '~/types/api'

// Suspender e excluir: longe das ações do dia a dia e sempre com confirmação.
const props = defineProps<{ user: AdminUser }>()
const emit = defineEmits<{ updated: [user: AdminUser] }>()

const admin = useAdminApi()
const toast = useToast()

const savingStatus = ref(false)
const suspendOpen = ref(false)
async function saveStatus(value: boolean, payload: ModerationPayload = {}): Promise<void> {
  savingStatus.value = true
  try {
    emit('updated', await admin.updateStatus(props.user.id, value, payload))
    suspendOpen.value = false
    toast.add({ title: value ? 'Conta reativada' : 'Conta suspensa', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Erro', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    savingStatus.value = false
  }
}

const deleteOpen = ref(false)
const deleting = ref(false)
async function confirmDelete(): Promise<void> {
  deleting.value = true
  try {
    await admin.deleteUser(props.user.id)
    toast.add({ title: 'Conta excluída', color: 'success' })
    await navigateTo('/admin/users')
  } catch (e) {
    deleteOpen.value = false
    toast.add({ title: 'Não foi possível excluir', description: getApiErrorMessage(e), color: 'error' })
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-triangle-alert" class="size-4 text-error" />
        <h2 class="font-display font-semibold">Suspender ou excluir</h2>
      </div>
    </template>
    <p v-if="user.is_superadmin" class="text-sm text-gray-600 dark:text-gray-400">Contas de admin não podem ser suspensas nem excluídas.</p>
    <div v-else class="divide-y divide-gray-100 dark:divide-gray-800">
      <div class="flex flex-col gap-3 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div class="text-sm">
          <p class="font-medium">{{ user.is_active ? 'Suspender a conta' : 'Reativar a conta' }}</p>
          <p class="mt-0.5 text-gray-600 dark:text-gray-400">
            {{ user.is_active
              ? 'A pessoa não entra mais e as páginas saem do ar na hora. Nada é apagado, e dá para voltar atrás.'
              : 'A pessoa volta a entrar, e as páginas publicadas voltam ao ar.' }}
          </p>
        </div>
        <UButton v-if="user.is_active" class="shrink-0 justify-center" variant="subtle" color="error" icon="i-lucide-user-x" @click="suspendOpen = true">Suspender</UButton>
        <UButton v-else class="shrink-0 justify-center" variant="subtle" color="success" icon="i-lucide-user-check" :loading="savingStatus" @click="saveStatus(true)">Reativar</UButton>
      </div>
      <div class="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div class="text-sm">
          <p class="font-medium">Excluir a conta</p>
          <p class="mt-0.5 text-gray-600 dark:text-gray-400">Apaga a pessoa e todas as páginas dela para sempre. Não dá para desfazer.</p>
        </div>
        <UButton class="shrink-0 justify-center" color="error" variant="subtle" icon="i-lucide-trash-2" @click="deleteOpen = true">Excluir</UButton>
      </div>
    </div>

    <ModerationModal
      v-model:open="suspendOpen"
      title="Suspender conta"
      confirm-label="Suspender"
      :loading="savingStatus"
      @confirm="saveStatus(false, $event)"
    >
      <p>
        <strong>{{ user.name }}</strong> não consegue mais entrar e todas as páginas saem do ar. Nada é
        apagado, e você pode reativar quando quiser.
      </p>
      <p v-if="['premium', 'gamer'].includes(user.plan)" class="mt-2 font-medium text-amber-800 dark:text-amber-300">
        Esta conta tem plano pago. Suspender não cancela a assinatura: se for definitivo, cancele na Stripe.
      </p>
    </ModerationModal>

    <UModal v-model:open="deleteOpen" title="Excluir a conta?">
      <template #body>
        <p class="text-sm text-gray-600 dark:text-gray-300">
          A conta de <strong>{{ user.name }}</strong> (<span class="break-all">{{ user.email }}</span>) e todas as páginas dela
          são apagadas para sempre. Não dá para desfazer.
        </p>
      </template>
      <template #footer>
        <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <UButton color="neutral" variant="ghost" class="w-full sm:w-auto" @click="deleteOpen = false">
            Cancelar
          </UButton>
          <UButton color="error" :loading="deleting" class="w-full sm:w-auto" @click="confirmDelete">
            Sim, excluir
          </UButton>
        </div>
      </template>
    </UModal>
  </UCard>
</template>
